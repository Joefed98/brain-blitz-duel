/**
 * The shine pass's review sheets and clips (25 Dec 2026, docs/design/shop-art-dec24/shine/). Review only: nothing the
 * app ships comes from here. The first step is run in each of two checkouts so both builds are drawn by their own code:
 *
 *   bun scripts/shots/shop-shine.ts capture <folder> [ids…]   the item still, on a player card at both phone widths, and
 *                                                            its clip's frames, from this checkout's art and code
 *   bun scripts/shots/shop-shine.ts sheet <now> <shine> <concepts> [ids…]   the three-panel sheets
 *
 *   bun scripts/shots/shop-shine.ts contrast [ids…]          the white name against what lies behind it
 *
 * <concepts> holds the brief's upgrades.png and ideas.png (scripts/shots/shop-art-sheet.ts). The clips are then joined by
 * scripts/shots/clip-webp.py.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { createCanvas, loadImage, type Image, type SKRSContext2D } from "@napi-rs/canvas";
import { chromium } from "playwright";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { COSMETICS_MOTION_CSS } from "../../src/design/identity/liveArt";
import { PlayerCard } from "../../src/design/identity/PlayerCard";
import { CHROMIUM, harnessPage, startHarnessServer } from "../player-card-lib";

const OUT = "docs/design/shop-art-dec24/shine";
export const SHINE: Readonly<Record<string, string>> = {
  "frame.s1-surge": "Season 1 Surge",
  "frame.championship": "Championship",
  "frame.firebird": "Firebird",
  "frame.diamond": "Diamond",
  "card-art.tier.charge": "Charge",
  "game-skin.apex.racing-stripes": "Racing Stripes",
};
/** A player's card is the phone's width less 16 px a side; a shop tile's picture is half of that less the gap. */
const CARDS = [
  [375, 667],
  [390, 844],
] as const;
const cardW = (vw: number) => vw - 32;
const TILE_W = 165;

const [mode, ...rest] = process.argv.slice(2);
const pick = (ids: string[]) => (ids.length ? ids : Object.keys(SHINE));

if (mode === "capture") {
  const [out, ...ids] = rest;
  if (!out) throw new Error("capture <folder> [ids]");
  mkdirSync(out, { recursive: true });
  const server = startHarnessServer();
  const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
  for (const id of pick(ids)) {
    if (id.startsWith("game-skin")) continue; // photographed in its game (scripts/shots/skin-stills.ts)
    const look = { cardArt: "card-art.joulz-navy", frame: "frame.plain", nameColour: null, avatar: { id: "captain-joulz", colour: 3, gem: null }, [id.startsWith("frame.") ? "frame" : "cardArt"]: id };
    const html = renderToStaticMarkup(createElement(PlayerCard, { look: look as never, name: "SkyRacer", playerNumber: 2046, title: null }));
    for (const [vw, vh] of CARDS) {
      const page = await (await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 3, reducedMotion: "reduce" })).newPage();
      server.setPage(harnessPage(`<style>${COSMETICS_MOTION_CSS}</style><div class="card" style="width:${vw}px;padding:14px 16px;box-sizing:border-box;background:#0b1230"><div style="width:${cardW(vw)}px">${html}</div></div>`));
      await page.goto(server.url, { waitUntil: "networkidle" });
      await page.locator(".card").first().screenshot({ path: join(out, `${id}.${vw}.png`) });
      await page.close();
    }
    // The clip: every animation on the card held and stepped, so each frame is exact however slow this machine is.
    const frames = join(out, "frames", id);
    mkdirSync(frames, { recursive: true });
    const page = await (await browser.newContext({ viewport: { width: 400, height: 260 }, deviceScaleFactor: 2 })).newPage();
    server.setPage(harnessPage(`<style>${COSMETICS_MOTION_CSS}</style><div class="card" style="width:360px;padding:14px 16px;box-sizing:border-box;background:#0b1230"><div style="width:328px">${html}</div></div>`));
    await page.goto(server.url, { waitUntil: "networkidle" });
    for (let i = 0; i < 56; i++) {
      await page.evaluate((t) => {
        for (const a of document.getAnimations()) {
          a.pause();
          a.currentTime = t;
        }
      }, 6000 + i * 100);
      await page.locator(".card").first().screenshot({ path: join(frames, `${String(i).padStart(3, "0")}.png`) });
    }
    await page.close();
    console.log(`${id} captured`);
  }
  await browser.close();
  server.stop();
} else if (mode === "sheet") {
  const [nowDir, shineDir, concepts, ...ids] = rest;
  if (!nowDir || !shineDir || !concepts) throw new Error("sheet <now> <shine> <concepts> [ids]");
  const { conceptCut } = await import("./shop-art-sheet");
  mkdirSync(OUT, { recursive: true });
  const [COL, GAP, PAD] = [480, 24, 28];
  const W = PAD * 2 + COL * 3 + GAP * 2;
  const fit = (g: SKRSContext2D, img: Image, x: number, y: number, w: number, h: number) => {
    const k = Math.min(w / img.width, h / img.height);
    g.drawImage(img, x + (w - img.width * k) / 2, y + (h - img.height * k) / 2, img.width * k, img.height * k);
  };
  for (const id of pick(ids)) {
    const skin = id.startsWith("game-skin");
    const concept = await loadImage(await conceptCut(concepts, id));
    const [big, tile, phones] = await Promise.all([
      Promise.all([nowDir, shineDir].map((d) => loadImage(readFileSync(join(d, `${id}.webp`))))),
      Promise.all([nowDir, shineDir].map((d) => loadImage(readFileSync(join(d, `${id}.shop.webp`))))),
      Promise.all(CARDS.map(([vw]) => Promise.all([nowDir, shineDir].map((d) => loadImage(readFileSync(join(d, `${id}.${vw}.png`))))))),
    ]);
    const bigH = Math.round((COL * big[1]!.height) / big[1]!.width);
    const tileH = Math.round((TILE_W * tile[1]!.height) / tile[1]!.width);
    const phoneH = phones.map(([, b], i) => Math.round((CARDS[i]![0] * b!.height) / b!.width));
    const rows: [string, number][] = [
      ["Large", bigH],
      [`Shop size (${TILE_W} px wide)`, tileH],
      ...CARDS.map(([vw, vh], i) => [skin ? `In its game, ${vw} × ${vh}` : `Player card at ${vw} × ${vh}`, phoneH[i]!] as [string, number]),
    ];
    const S = 2;
    const H = 118 + rows.reduce((s, [, h]) => s + h + 46, 0) + 10;
    const c = createCanvas(W * S, H * S);
    const g = c.getContext("2d");
    g.scale(S, S);
    g.imageSmoothingQuality = "high";
    g.fillStyle = "#070b1a";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#ffffff";
    g.font = "bold 34px sans-serif";
    g.fillText(SHINE[id]!, PAD, 50);
    g.font = "bold 18px sans-serif";
    ["Concept (the target picture)", skin ? "Now (the batch today)" : "Now (PR 955)", "Shine pass"].forEach((t, i) => {
      g.fillStyle = i === 2 ? "#ffcc62" : "#97def6";
      g.fillText(t, PAD + i * (COL + GAP), 90);
    });
    let y = 118;
    rows.forEach(([label, h], r) => {
      g.fillStyle = "#9aa6cc";
      g.font = "14px sans-serif";
      g.fillText(label, PAD, y + 8);
      const w = r === 0 ? COL : r === 1 ? TILE_W : CARDS[r - 2]![0];
      const three = [concept, ...(r === 0 ? big : r === 1 ? tile : phones[r - 2]!)];
      three.forEach((img, i) => {
        const x = PAD + i * (COL + GAP) + (COL - w) / 2;
        // The concept is one picture: shown at each size as it stands.
        const inset = i === 0 && r > 1 && !skin ? 16 : 0;
        fit(g, img, x + inset, y + 18, w - inset * 2, h);
      });
      y += h + 46;
    });
    writeFileSync(join(OUT, `${id}.webp`), await c.encode("webp", 88));
    console.log(join(OUT, `${id}.webp`));
  }
} else if (mode === "contrast") {
  // The name's own ground on each item, the letters hidden, every light layer sampled through its loop: the lowest
  // contrast of the white name against the 99th percentile of the brightness under its letters.
  const server = startHarnessServer();
  const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
  const page = await (await browser.newContext({ viewport: { width: 375, height: 200 }, deviceScaleFactor: 2 })).newPage();
  const lin = (v: number) => (v <= 10 ? v / 3294 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  for (const id of pick(rest).filter((q) => !q.startsWith("game-skin"))) {
    const look = { cardArt: "card-art.joulz-navy", frame: "frame.plain", nameColour: null, avatar: { id: "captain-joulz", colour: 3, gem: null }, [id.startsWith("frame.") ? "frame" : "cardArt"]: id };
    // The longest name the game allows is the worst case: it runs furthest over the art.
    const html = renderToStaticMarkup(createElement(PlayerCard, { look: look as never, name: "Thunderstruck42", playerNumber: 2046, title: null }));
    server.setPage(harnessPage(`<style>${COSMETICS_MOTION_CSS}</style><div style="width:343px;padding:16px">${html}</div>`));
    await page.goto(server.url, { waitUntil: "networkidle" });
    const box = (await page.locator(".pcard-name").first().boundingBox())!;
    // Only what lies under the letters themselves counts: the pixels that change when the name is hidden.
    const still = () => page.evaluate((ms) => {
      for (const a of document.getAnimations()) {
        a.pause();
        a.currentTime = ms;
      }
    }, 6000);
    const pixels = async () => {
      const img = await loadImage(await page.screenshot({ clip: box }));
      const g = createCanvas(img.width, img.height).getContext("2d");
      g.drawImage(img, 0, 0);
      return g.getImageData(0, 0, img.width, img.height).data;
    };
    await still();
    const shown = await pixels();
    await page.addStyleTag({ content: ".pcard-name{color:transparent!important;-webkit-text-fill-color:transparent!important}" });
    const bare = await pixels();
    const under: number[] = [];
    for (let i = 0; i < bare.length; i += 4) if (Math.abs(shown[i]! - bare[i]!) + Math.abs(shown[i + 1]! - bare[i + 1]!) + Math.abs(shown[i + 2]! - bare[i + 2]!) > 60) under.push(i);
    if (under.length < 2000) throw new Error(`${id}: the name's letters weren't found (${under.length} px)`);
    let worst = 99;
    for (let t = 6000; t < 12000; t += 400) {
      await page.evaluate((ms) => {
        for (const a of document.getAnimations()) {
          a.pause();
          a.currentTime = ms;
        }
      }, t);
      const d = await pixels();
      const lum: number[] = [];
      for (const i of under) lum.push(0.2126 * lin(d[i]!) + 0.7152 * lin(d[i + 1]!) + 0.0722 * lin(d[i + 2]!));
      lum.sort((a, b) => a - b);
      worst = Math.min(worst, 1.05 / (lum[Math.floor(lum.length * 0.99)]! + 0.05));
    }
    console.log(`${id}: ${worst.toFixed(1)}:1 at its brightest moment`);
  }
  await browser.close();
  server.stop();
} else throw new Error(`capture or sheet, not ${mode} (${existsSync(OUT)})`);
