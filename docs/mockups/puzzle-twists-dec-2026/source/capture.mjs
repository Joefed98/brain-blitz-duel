// Draws every frame of the puzzle-twist gallery at 375×667 and 390×844, checks it, and builds
// one contact sheet per game and size.
//   node docs/mockups/puzzle-twists-dec-2026/source/capture.mjs [game…]
// Checks on every frame (the run fails if one breaks): no text under 10 px (HTML and SVG,
// measured as drawn), no "…" anywhere, every tap target (data-hit) at least 44 × 44 px,
// nothing spilling past the screen's edge.
import { chromium } from "playwright";
import { existsSync, mkdirSync, copyFileSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { css, screen, reveal, esc, T } from "./kit.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const repo = resolve(root, "../../..");
const font = `data:font/woff2;base64,${readFileSync(join(repo, "public/fonts/archivo-var-latin.woff2")).toString("base64")}`;
const ALL = ["checkout", "push", "balance", "tents", "gravity", "lightup", "kakuro", "trail", "spotdiff", "flood"];
const pick = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const games = pick.length ? pick : ALL;
const TODAY = process.env.TODAY_DIR; // optional: folder of today's captures (scripts/shots/capture.ts)
const SIZES = [[375, 667], [390, 844]];

const page$ = (body) => `<!doctype html><html><head><meta charset="utf-8"><style>${css(font)}</style></head><body>${body}</body></html>`;

// Size each board's SVG to the space between the figure and the controls (the frame's rule:
// the board centred, as big as the space allows).
const FIT = () => {
  for (const st of document.querySelectorAll(".stage")) {
    const stack = [...st.querySelectorAll(".bd > div > svg")];
    if (stack.length) {
      const [, , vw, vh] = stack[0].getAttribute("viewBox").split(/\s+/).map(Number);
      const n = stack.length;
      const s = Math.min((st.clientWidth - 26) / vw, (st.clientHeight - 14 - 8 * (n - 1)) / (n * vh));
      for (const sv of stack) { sv.setAttribute("width", (vw * s).toFixed(1)); sv.setAttribute("height", (vh * s).toFixed(1)); }
      continue;
    }
    const svg = st.querySelector(".bd > svg"); if (!svg) continue;
    const [, , vw, vh] = svg.getAttribute("viewBox").split(/\s+/).map(Number);
    const cap = Number(svg.dataset.maxw || 9999);
    const aw = Math.min(st.clientWidth - 26, cap), ah = st.clientHeight - 14;
    const s = Math.min(aw / vw, ah / vh);
    svg.setAttribute("width", (vw * s).toFixed(1)); svg.setAttribute("height", (vh * s).toFixed(1));
  }
};

const CHECK = () => {
  const out = [];
  const scr = document.querySelector(".screen").getBoundingClientRect();
  for (const el of document.querySelectorAll("body *")) {
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (own) {
      const t = el.textContent;
      if (t.includes("…") || t.includes("...")) out.push(`ellipsis: ${t.slice(0, 40)}`);
      let px;
      if (el instanceof SVGElement) {
        const fs = parseFloat(getComputedStyle(el).fontSize);
        const m = el.getScreenCTM();
        px = fs * Math.hypot(m.a, m.b);
      } else px = parseFloat(getComputedStyle(el).fontSize);
      if (px < 9.95) out.push(`small text ${px.toFixed(1)}px: ${t.trim().slice(0, 30)}`);
      const r = el.getBoundingClientRect();
      if (r.width && (r.right > scr.right + 0.5 || r.left < scr.left - 0.5 || r.bottom > scr.bottom + 0.5)) out.push(`off screen: ${t.trim().slice(0, 30)}`);
    }
  }
  for (const el of document.querySelectorAll("[data-hit]")) {
    const r = el.getBoundingClientRect();
    if (r.width < 43.5 || r.height < 43.5) out.push(`target ${r.width.toFixed(0)}×${r.height.toFixed(0)}: ${el.textContent.trim().slice(0, 20)}`);
  }
  const bd = document.querySelector(".bd");
  if (bd) { const r = bd.getBoundingClientRect(); if (r.bottom > scr.bottom || r.right > scr.right + 0.5) out.push("board off screen"); }
  return out;
};

const exe = process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium";
const browser = await chromium.launch(existsSync(exe) ? { executablePath: exe } : {});
let fails = 0;
for (const id of games) {
  const game = (await import(`./games/${id}.mjs`)).default;
  for (const [W, H] of SIZES) {
    const dir = join(root, id, `${W}x${H}`);
    mkdirSync(dir, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const shots = [];
    if (TODAY) {
      // TODAY_DIR may list several folders (colon separated); a play frame wins over an intro frame
      const cands = TODAY.split(":").flatMap((d) => ["play", "intro"].map((ph) => join(d, `${id}-${W}x${H}-${ph}-after.png`)));
      const src = cands.find((c) => existsSync(c));
      if (src) copyFileSync(src, join(dir, src.includes("-intro-") ? "0-today-intro.png" : "0-today.png"));
    }
    for (const [i, f] of game.frames.entries()) {
      const html = f.reveal ? reveal(game, f.reveal, W, H) : screen(game, f, W, H);
      await page.setContent(page$(html));
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(FIT);
      const probs = await page.evaluate(CHECK);
      if (probs.length) { fails++; console.log(`FAIL ${id} ${W}x${H} ${f.id}:\n  ${probs.join("\n  ")}`); }
      const file = `${i + 1}-${f.id}.png`;
      await page.screenshot({ path: join(dir, file) });
      shots.push({ file, title: f.title });
    }
    await ctx.close();
    // contact sheet: today (if captured) beside the frames, titles underneath
    const cells = [];
    if (existsSync(join(dir, "0-today.png"))) cells.push({ file: "0-today.png", title: "Today (live app capture)" });
    else if (existsSync(join(dir, "0-today-intro.png"))) cells.push({ file: "0-today-intro.png", title: "Today (live app capture: the round’s intro; the play screen would not open in the capture tool)" });
    else cells.push({ file: null, title: game.todayNote ?? "Today: see the game page" });
    cells.push(...shots);
    const sheetW = cells.length * (W + 24) + 24;
    const sheet = `<div style="background:#0B0F1C;padding:20px 12px 16px;width:${sheetW}px;font-family:Archivo">
      <div style="color:${T.text};font-size:26px;font-weight:900;padding:0 12px 4px">${esc(game.name)} · ${esc(game.twist)}</div>
      <div style="color:${T.text2};font-size:15px;font-weight:600;padding:0 12px 14px">${W} × ${H} · Today, then the upgrade · Pictures only: nothing here is built</div>
      <div style="display:flex">${cells.map((c, k) => `<div style="width:${W}px;margin:0 12px">
        ${c.file ? `<img src="data:image/png;base64,${readFileSync(join(dir, c.file)).toString("base64")}" style="width:${W}px;height:${H}px;display:block;border-radius:6px;${k === 0 ? "outline:2px dashed #8F9BBF;outline-offset:3px" : ""}">` : `<div style="width:${W}px;height:${H}px;border:2px dashed #8F9BBF;border-radius:6px;display:grid;place-items:center;color:#B5C6DD;font-size:16px;padding:30px;text-align:center">${esc(c.title)}</div>`}
        <div style="color:${k === 0 ? T.text3 : T.text};font-size:15px;font-weight:700;padding-top:10px;line-height:19px">${k === 0 ? "" : `${k}. `}${esc(c.title)}</div></div>`).join("")}</div></div>`;
    const sp = await browser.newPage({ viewport: { width: sheetW, height: H + 140 }, deviceScaleFactor: 1 });
    await sp.setContent(page$(sheet));
    await sp.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
    await sp.screenshot({ path: join(root, id, `sheet-${W}x${H}.png`), fullPage: true });
    await sp.close();
  }
  console.log(`${id}: ${game.frames.length} frames × 2 sizes`);
}
await browser.close();
if (fails) { console.log(`${fails} frame(s) failed the checks`); process.exit(1); }
console.log("all frames pass: text ≥ 10 px, no ellipsis, targets ≥ 44 px, nothing off screen");
