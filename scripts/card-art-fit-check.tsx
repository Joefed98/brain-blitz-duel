/**
 * card-art-fit-check (stage 6, PR 1; headless Chromium, ~1–2 min). Draws every one of the 32 card arts in every live
 * frame (16), as the full card and the mini card at 40, 56, 72, 96, 112 and 150 px, plus chips and discs, and fails on:
 *  1. frame windows out of date (frameWindows.data.ts against the drawings, bun scripts/card-frame-windows.ts);
 *  2. stretching: a crop whose shape differs from its window's by more than 0.5 %, or a crop outside the art;
 *  3. art outside the frame's window: the art's clip box must be the frame's measured window, at every size;
 *  4. anything drawn outside the card's own bounds (frame, glow, crackle, pins, emblem): every pixel round each card is
 *     the page's own colour, with the frames' motion on and off;
 *  5. anything clipped (changed with Joe's approval, 4 Dec 2026, stage 6 PR 7: names never cut, chips in narrow rows): every pin, emblem, pill, avatar and line inside the frame's content box (clear of plates and
 *     tabs); no text cut off, names included (Joe, 4 Dec 2026: no "…" anywhere; a name shrinks, then takes two lines, never
 *     more), on the cards and on chips in narrow rows; at most two pins on the mini card, none below 96 px; text at its
 *     floor (names and lines 12 px, the number and constellation 11 px);
 *  6. any text line under 4.5:1: the name, Title line, signature line and constellation, measured against the art
 *     under them (the brightest 2 % of the pixels in each line's box, with the letters hidden and their shadow kept). Names in a name colour item are its own art
 *     (transparent text with an image fill and a dark edge) and are not measured here.
 *
 * The cards are mounted by React in the browser (player-card-client.tsx), so the names' measured fit runs as in the app.
 * A canary that draws outside its box on purpose proves the outside-the-card test can see a bleed. `--part=k/n` checks
 * every n-th page from the k-th (the frames, then the player kinds); part 1 also measures the frame windows.
 *
 *   bun scripts/card-art-fit-check.tsx [--part=k/n]
 */
import { readFileSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";

import { miniLayers, MINI_HEIGHTS, type CardPlayer } from "../src/design/identity/card";
import { CARD_ARTS, FRAMES } from "../src/design/identity/liveArt";
import { measureFrameWindows, windowsSource, WINDOWS_FILE } from "./card-frame-windows";
import { CHROMIUM, clientPage, startHarnessServer, TEST_PLAYERS, type CardSpec } from "./player-card-lib";

const failures: string[] = [];
let checks = 0;
const check = (ok: boolean, message: string) => {
  checks++;
  if (!ok) failures.push(message);
};

if (!CHROMIUM) {
  console.log("FAIL card-art-fit-check: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}

/** The page round the cards: a colour no card uses, so a pixel of a card outside its bounds shows. */
const PAGE_RGB = [255, 0, 255] as const;
const PAGE_CSS = `html,body{background:rgb(${PAGE_RGB.join(",")})!important}body{padding:8px}.grid{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start}`;
// The letters' fill is hidden but their shadow kept: the contrast is judged against what is really behind each letter,
// the art under the card's fade and the text's own dark halo (Joe's review of #550: a soft text shadow may help).
const HIDE_TEXT = `.jzcard-name,.jzcard-mini-title,.jzcard-mini-sig,.jzcard-full-title,.jzcard-full-sig,.jzcard-con-game,.jzcard-full-name{color:transparent!important;-webkit-text-fill-color:transparent!important}.jzcard-mark,.jzcard-full-sig i{visibility:hidden!important}`;

const partArg = process.argv.find((a) => a.startsWith("--part="))?.slice(7);
const [PART, PARTS] = partArg ? partArg.split("/").map(Number) as [number, number] : [1, 1];
const ARTS = Object.keys(CARD_ARTS);
const FRAME_IDS = Object.keys(FRAMES);
const playerFor = (art: string, frame: string, base: CardPlayer = TEST_PLAYERS.nova): CardPlayer => ({ ...base, look: { ...base.look!, cardArt: art, frame, nameColour: null } });

// Changed with Joe's approval, 4 Dec 2026 (stage 6 PR 7): the widest 16-character names, in the frames and on chips.
/** A 16-code-point guest name with spaces, and the widest 16-character username (capitals). */
const LONG_GUEST: CardPlayer = { kind: "guest", name: "Swift Comet Zone", guestColour: 4 };
const WIDE_NAME = "WWWWWWWWWWWWWWWW";

function framePage(frame: string): CardSpec[] {
  const cards: CardSpec[] = [];
  for (const art of ARTS) {
    const p = playerFor(art, frame, art.length % 2 ? TEST_PLAYERS.nova : TEST_PLAYERS.long);
    cards.push({ kind: "full", player: p, width: 300 });
    for (const h of MINI_HEIGHTS) cards.push({ kind: "mini", player: p, height: h });
    // Changed with Joe's approval, 4 Dec 2026 (stage 6 PR 7, the card band): every art in every frame on the band, at
    // a lobby cell's width (104 px) and a full row's (330 px).
    // Changed with Joe's approval, 4 Dec 2026 (stage 6 PR 7: the 60 px band)
    cards.push({ kind: "band", player: p, width: 104, height: 60 }, { kind: "band", player: p, width: 330 });
  }
  const p = playerFor("card-art.joulz-navy", frame);
  const wide = { ...playerFor("card-art.joulz-navy", frame, TEST_PLAYERS.long), name: WIDE_NAME };
  for (const h of MINI_HEIGHTS) cards.push({ kind: "mini", player: wide, height: h });
  cards.push({ kind: "full", player: wide, width: 240 });
  // Changed with Joe's approval, 4 Dec 2026 (stage 6 PR 7, the card band): the widest name on the band.
  // Changed with Joe's approval, 4 Dec 2026 (stage 6 PR 7: the 60 px band)
  for (const w of [104, 200, 330]) cards.push({ kind: "band", player: wide, width: w, height: 60 });
  cards.push({ kind: "chip", player: p, width: 220, signature: true }, { kind: "disc", player: p, size: 40 }, { kind: "disc", player: p, size: 20 });
  return cards;
}

/** Every other player kind once, at every size; chips in narrow rows (the lobby's two columns at 375 leave about 110 px). */
function kindsPage(): CardSpec[] {
  const cards: CardSpec[] = [];
  for (const [k, p] of [...Object.entries(TEST_PLAYERS), ["longGuest", LONG_GUEST] as const]) {
    void k;
    cards.push({ kind: "full", player: p, width: 240 }, { kind: "full", player: p, width: 343 });
    for (const h of MINI_HEIGHTS) cards.push({ kind: "mini", player: p, height: h }, { kind: "mini", player: p, height: h, blank: true });
    for (const w of [150, 200, 320]) cards.push({ kind: "chip", player: p, width: w, signature: true });
    // Changed with Joe's approval, 4 Dec 2026 (stage 6 PR 7, the card band): guests and hidden players keep the chip.
    for (const w of [104, 200, 330]) cards.push({ kind: "band", player: p, width: w });
    cards.push({ kind: "disc", player: p, size: 28 });
  }
  // The canary: a box that draws 2 px outside itself on purpose; the ring test must see it.
  cards.push({ kind: "html", html: `<span class="jzcard-disc" data-card-size="canary" style="display:inline-block;width:20px;height:20px;box-shadow:0 0 0 2px rgb(0,0,0)"></span>` });
  return cards;
}

interface Measured {
  cards: { x: number; y: number; w: number; h: number; label: string }[];
  problems: string[];
  text: { x: number; y: number; w: number; h: number; rgb: [number, number, number]; what: string }[];
}

/** Geometry inside the page (no pixels): crops, windows, clipping, pins, text overflow; text boxes for the contrast pass. */
async function measure(page: import("playwright").Page): Promise<Measured> {
  return page.evaluate(() => {
    const problems: string[] = [];
    const cards: Measured["cards"] = [];
    const text: Measured["text"] = [];
    const rgb = (c: string) => (c.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map(Number) as [number, number, number];
    const inside = (a: DOMRect, b: { left: number; top: number; right: number; bottom: number }, slack = 0.75) => a.left >= b.left - slack && a.top >= b.top - slack && a.right <= b.right + slack && a.bottom <= b.bottom + slack;
    // Changed with Joe's approval, 4 Dec 2026 (stage 6 PR 7, the card band): the band (a row's name area on the card's
    // art): clipped to itself, the art never stretched, the avatar, name and emblem inside it, the name never cut (at
    // most two lines, no "…", at least 10 px: Joe's band rule, shrink to 10 px then two lines), plain names measured
    // for contrast like the cards'.
    for (const band of document.querySelectorAll<HTMLElement>(".jzcard-band")) {
      const R = band.getBoundingClientRect();
      const label = `band ${band.dataset.frame ?? ""} ${band.dataset.cardArt ?? ""} ${Math.round(R.width)}w`;
      cards.push({ x: R.left + scrollX, y: R.top + scrollY, w: R.width, h: R.height, label });
      if (getComputedStyle(band).overflow !== "hidden") problems.push(`${label}: the band is not clipped to its own bounds`);
      const win = band.querySelector<HTMLElement>("[data-card-window]");
      if (!win) problems.push(`${label}: no card art`);
      else {
        const W = win.getBoundingClientRect();
        const [, , cw, ch] = (win.dataset.crop ?? "0 0 1 1").split(" ").map(Number);
        if (Math.abs(cw! / ch! / (W.width / W.height) - 1) > 0.02) problems.push(`${label}: the art is stretched`);
      }
      if (!band.querySelector("[data-card-frame]")) problems.push(`${label}: no frame edge`);
      for (const part of band.querySelectorAll<HTMLElement>(".jzcard-ring, .jzcard-emblem")) if (!inside(part.getBoundingClientRect(), R.toJSON())) problems.push(`${label}: ${part.className.split(" ")[0]} reaches past the band`);
      const n = band.querySelector<HTMLElement>(".jzcard-name");
      if (!n) {
        problems.push(`${label}: no name`);
        continue;
      }
      const range = document.createRange();
      range.selectNodeContents(n);
      const T = range.getBoundingClientRect();
      if (n.scrollWidth > n.clientWidth + 1 || T.right > R.right - 1 || T.left < R.left || T.top < R.top - 1 || T.bottom > R.bottom + 1) problems.push(`${label}: the name "${n.textContent}" is cut off`);
      const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
      if (lines > 2) problems.push(`${label}: the name "${n.textContent}" takes ${lines} lines`);
      if ((n.textContent ?? "").includes("…")) problems.push(`${label}: the name has an ellipsis`);
      const px = parseFloat(getComputedStyle(n).fontSize);
      if (px < 9.99) problems.push(`${label}: the name is ${px.toFixed(1)} px (at least 10)`);
      if (n.hasAttribute("data-plain")) for (const r of range.getClientRects()) if (r.width >= 2) text.push({ x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height, rgb: rgb(getComputedStyle(n).color), what: `${label} name` });
    }
    for (const el of document.querySelectorAll<HTMLElement>(".jzcard, .jzcard-chip, .jzcard-disc")) {
      const R = el.getBoundingClientRect();
      const label = `${el.dataset.cardSize ?? "chip"} ${el.dataset.frame ?? ""} ${el.dataset.cardArt ?? ""} ${el.dataset.cardHeight ?? Math.round(R.width) + "w"} ${el.dataset.cardKind ?? ""}${el.hasAttribute("data-card-blank") ? " blank" : ""}`.trim();
      cards.push({ x: R.left + scrollX, y: R.top + scrollY, w: R.width, h: R.height, label });
      // Changed with Joe's approval, 4 Dec 2026 (stage 6 PR 7): names never cut (Joe, 4 Dec 2026: no "…" anywhere).
      // Names, on every size (chips too): never cut, at most two lines, never past the box they sit in.
      for (const n of el.querySelectorAll<HTMLElement>(el.classList.contains("jzcard") ? ".jzcard-name" : ".jzcard-chip-name")) {
        if (n.closest(".jzcard") !== (el.classList.contains("jzcard") ? el : null) && el.classList.contains("jzcard")) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        const T = range.getBoundingClientRect();
        const N = n.getBoundingClientRect();
        if (n.scrollWidth > n.clientWidth + 1 || T.right > N.right + 1 || T.left < N.left - 1) problems.push(`${label}: the name "${n.textContent}" is cut off`);
        const lh = parseFloat(getComputedStyle(n).lineHeight) || parseFloat(getComputedStyle(n).fontSize) * 1.2;
        const lines = Math.round(range.getClientRects().length ? new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size : N.height / lh);
        if (lines > 2) problems.push(`${label}: the name "${n.textContent}" takes ${lines} lines`);
        if ((n.textContent ?? "").includes("…")) problems.push(`${label}: the name has an ellipsis`);
        const px = parseFloat(getComputedStyle(n).fontSize);
        const floor = 12;
        if (px < floor - 0.01) problems.push(`${label}: the name is ${px.toFixed(1)} px (at least ${floor})`);
        const box = el.getBoundingClientRect();
        if (!el.classList.contains("jzcard") && (N.right > box.right + 1 || T.right > box.right + 1)) problems.push(`${label}: the name runs past its row`);
      }
      if (!el.classList.contains("jzcard")) continue;
      if (getComputedStyle(el).overflow !== "hidden") problems.push(`${label}: the card is not clipped to its own bounds`);
      // The art's window and crop.
      const win = el.querySelector<HTMLElement>("[data-card-window]");
      if (win) {
        const W = win.getBoundingClientRect();
        const [, , cw, ch] = (win.dataset.crop ?? "0 0 1 1").split(" ").map(Number);
        const shape = cw! / ch! / (W.width / W.height);
        if (Math.abs(shape - 1) > 0.005) problems.push(`${label}: the art is stretched (crop ${(cw! / ch!).toFixed(3)}, window ${(W.width / W.height).toFixed(3)})`);
        const [cx, cy] = (win.dataset.crop ?? "0 0").split(" ").map(Number);
        if (cx! < -0.01 || cy! < -0.01 || cx! + cw! > 300.01 || cy! + ch! > 112.01) problems.push(`${label}: the crop runs outside the art`);
        if (getComputedStyle(win).overflow !== "hidden") problems.push(`${label}: the art is not clipped to the window`);
        const u = parseFloat(getComputedStyle(el).getPropertyValue("--jzcard-u"));
        const exp = (el.dataset.cardSize === "full" ? [9, 9, 9, 9] : (window as unknown as { __windows: Record<string, number[]> }).__windows[el.dataset.frame ?? ""]) ?? [];
        const got = [W.top - R.top, R.right - W.right, R.bottom - W.bottom, W.left - R.left].map((v) => v / u);
        if (exp.length !== 4 || got.some((g, i) => Math.abs(g - exp[i]!) > 0.6)) problems.push(`${label}: the art's window ${got.map((g) => g.toFixed(1)).join(" ")} is not the frame's ${exp.join(" ")}`);
      }
      // Nothing clipped: everything inside the content box (the mini card's row; the full card's lines inside its window).
      const row = el.querySelector<HTMLElement>(".jzcard-row");
      const box = row && el.dataset.cardSize === "mini" ? row.getBoundingClientRect() : { left: R.left + 9 * (R.width / 320), top: R.top + 9 * (R.width / 320), right: R.right - 9 * (R.width / 320), bottom: R.bottom - 9 * (R.width / 320) };
      for (const part of el.querySelectorAll<HTMLElement>(".jzcard-pin, .jzcard-emblem, .jzcard-pill, .jzcard-ring, .jzcard-initial, .jzcard-hidden-disc, .jzcard-blank-socket, .jzcard-mini-title, .jzcard-mini-sig, .jzcard-full-title, .jzcard-full-sig, .jzcard-con-game, .jzcard-marks, .jzcard-name, .jzcard-number, .jzcard-socket")) {
        const P = part.getBoundingClientRect();
        if (!P.width) continue;
        if (!inside(P, box)) problems.push(`${label}: ${part.className.split(" ")[0]} reaches past the card's content box`);
        const isName = part.classList.contains("jzcard-name");
        // A guest's initial is a one-letter mark sized to its disc (46 %, as PlayerBadge), not a line of text.
        if (part.textContent?.trim() && !part.classList.contains("jzcard-initial")) {
          const px = parseFloat(getComputedStyle(part).fontSize);
          // Changed with Joe's approval, 4 Dec 2026 (stage 6 PR 7): the name's floor 12 px (13 before; a two-line name and the full card's go to 12).
          const floor = isName ? 12 : part.classList.contains("jzcard-number") || part.classList.contains("jzcard-con-game") ? 11 : 12;
          if (px < floor - 0.01) problems.push(`${label}: ${part.className.split(" ")[0]} is ${px.toFixed(1)} px (at least ${floor})`);
        }
        if (!isName && part.scrollWidth > part.clientWidth + 1 && getComputedStyle(part).overflow !== "visible") problems.push(`${label}: ${part.className.split(" ")[0]} is cut off`);
        for (const t of part.querySelectorAll<HTMLElement>(".jzcard-sig-text")) if (t.scrollWidth > t.clientWidth + 1) problems.push(`${label}: the signature line is cut off`);
      }
      if (el.dataset.cardSize === "mini") {
        const h = Number(el.dataset.cardHeight);
        const pins = el.querySelectorAll(".jzcard-pin").length;
        const allowed = h >= 112 ? 2 : h >= 96 ? 1 : 0;
        if (pins > allowed) problems.push(`${label}: ${pins} pins (at most ${allowed} at ${h} px)`);
      }
      // Text over art, for the contrast pass.
      if (el.dataset.cardKind === "card")
        for (const [sel, what] of [
          [".jzcard-name", "name"],
          [".jzcard-mini-title, .jzcard-full-title", "Title line"],
          [".jzcard-mini-sig .jzcard-sig-text, .jzcard-full-sig .jzcard-sig-text", "signature line"],
          [".jzcard-con-game", "constellation"],
        ] as const)
          for (const t of el.querySelectorAll<HTMLElement>(sel)) {
            // A name colour item (gold leaf, chrome…) paints its letters as art with its own dark edge; its text colour
            // is transparent, so only plain names are measured here (identity-motion-check judges the items).
            if (t.classList.contains("jzcard-name") && !t.hasAttribute("data-plain")) continue;
            const range = document.createRange();
            range.selectNodeContents(t);
            const r0 = range.getBoundingClientRect();
            const E = t.getBoundingClientRect();
            const x0 = Math.max(r0.left, E.left), x1 = Math.min(r0.right, E.right);
            if (x1 - x0 < 2) continue;
            text.push({ x: x0 + scrollX, y: r0.top + scrollY, w: x1 - x0, h: r0.height, rgb: rgb(getComputedStyle(t).color), what: `${label} ${what}` });
          }
    }
    return { cards, problems, text };
  });
}

const lin = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const lum = (r: number, g: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);

async function pixels(png: Buffer) {
  const img = await loadImage(png);
  const c = createCanvas(img.width, img.height);
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  return ctx.getImageData(0, 0, img.width, img.height);
}

const { chromium } = await import("playwright");
const server = startHarnessServer();
const browser = await chromium.launch({ executablePath: CHROMIUM });
let worstContrast = { ratio: 99, what: "" };
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });

  // 1. Windows.
  const windows = await measureFrameWindows(page, server.url, server.setPage);
  if (PART === 1) check(readFileSync(WINDOWS_FILE, "utf8") === windowsSource(windows), "frameWindows.data.ts is out of date: run bun scripts/card-frame-windows.ts");
  const windowArt = Object.fromEntries(Object.entries(windows).map(([k, v]) => [k, v.art]));

  const pages: [string, CardSpec[]][] = [...FRAME_IDS.map((f) => [f, framePage(f)] as [string, CardSpec[]]), ["every player kind", kindsPage()] as [string, CardSpec[]]].filter((_, i) => i % PARTS === PART - 1);
  for (const motion of ["reduce", "no-preference"] as const) {
    await page.emulateMedia({ reducedMotion: motion });
    for (const [name, body] of pages) {
      if (motion === "no-preference" && name === "every player kind") continue;
      // Changed with Joe's approval, 4 Dec 2026 (stage 6 PR 7): the cards are mounted in the browser (clientPage), so FitName measures as in the app.
      server.setPage(clientPage(body, { extraCss: PAGE_CSS, rootClass: "grid" }));
      await page.goto(`${server.url}/`);
      await page.evaluate((w) => ((window as unknown as { __windows: unknown }).__windows = w), windowArt);
      await page.waitForSelector("html[data-ready]", { timeout: 60_000 });
      await page.waitForLoadState("networkidle");
      const m = await measure(page);
      // 2, 3, 5.
      if (motion === "reduce") for (const p of m.problems) check(false, `${name}: ${p}`);
      check(m.cards.length > 0, `${name}: cards drawn`);
      // 4. Nothing outside the card: the 3 px ring round every card is the page's colour.
      const shot = await pixels(await page.screenshot({ fullPage: true, animations: motion === "reduce" ? "disabled" : "allow" }));
      const at = (x: number, y: number) => {
        const i = (y * shot.width + x) * 4;
        return [shot.data[i]!, shot.data[i + 1]!, shot.data[i + 2]!];
      };
      for (const c of m.cards) {
        let bad = 0;
        const x0 = Math.floor(c.x) - 3, x1 = Math.ceil(c.x + c.w) + 2, y0 = Math.floor(c.y) - 3, y1 = Math.ceil(c.y + c.h) + 2;
        const ring: [number, number][] = [];
        for (let x = x0; x <= x1; x++) ring.push([x, y0], [x, y0 + 1], [x, y1 - 1], [x, y1]);
        for (let y = y0; y <= y1; y++) ring.push([x0, y], [x0 + 1, y], [x1 - 1, y], [x1, y]);
        for (const [x, y] of ring) {
          if (x < 0 || y < 0 || x >= shot.width || y >= shot.height) continue;
          const [r, g, b] = at(x, y);
          if (Math.abs(r - PAGE_RGB[0]) + Math.abs(g - PAGE_RGB[1]) + Math.abs(b - PAGE_RGB[2]) > 6) bad++;
        }
        if (c.label.startsWith("canary")) check(bad > 0, `${name}: the canary drew outside its box and the ring test did not see it`);
        else check(bad === 0, `${name} (motion ${motion}): ${c.label}: ${bad} pixel(s) drawn outside the card`);
      }
      // 6. Contrast, with the text hidden.
      if (motion === "reduce") {
        await page.addStyleTag({ content: HIDE_TEXT });
        const bare = await pixels(await page.screenshot({ fullPage: true, animations: "disabled" }));
        for (const t of m.text) {
          const ls: number[] = [];
          for (let y = Math.max(0, Math.floor(t.y)); y < Math.min(bare.height, Math.ceil(t.y + t.h)); y++)
            for (let x = Math.max(0, Math.floor(t.x)); x < Math.min(bare.width, Math.ceil(t.x + t.w)); x++) {
              const i = (y * bare.width + x) * 4;
              ls.push(lum(bare.data[i]!, bare.data[i + 1]!, bare.data[i + 2]!));
            }
          if (!ls.length) continue;
          ls.sort((a, b) => a - b);
          const bg = ls[Math.floor(ls.length * 0.98)]!;
          const ratio = (lum(...t.rgb) + 0.05) / (bg + 0.05);
          if (ratio < worstContrast.ratio) worstContrast = { ratio, what: t.what };
          check(ratio >= 4.5, `${t.what}: ${ratio.toFixed(2)}:1 over the art (needs 4.5:1)`);
        }
      }
    }
  }
  // The mini card's pins by height, read back from the rule (a guard against the rule drifting from the check).
  for (const h of MINI_HEIGHTS) check(miniLayers(h).pins <= 2, `the rule allows at most two pins at ${h} px`);
} finally {
  await browser.close();
  server.stop();
}

if (failures.length) {
  for (const f of failures.slice(0, Number(process.env.CARD_FIT_SHOW ?? 60))) console.log(`FAIL ${f}`);
  if (failures.length > 60) console.log(`… and ${failures.length - 60} more`);
  console.log(`FAIL card-art-fit-check: ${failures.length} of ${checks} failed`);
  process.exit(1);
}
console.log(`PASS card-art-fit-check${partArg ? ` (part ${PART}/${PARTS})` : ""}: ${checks} checks; ${ARTS.length} arts × ${FRAME_IDS.length} frames at the full card and ${MINI_HEIGHTS.length} mini heights, chips and discs; lowest contrast ${worstContrast.ratio.toFixed(1)}:1 (${worstContrast.what})`);
