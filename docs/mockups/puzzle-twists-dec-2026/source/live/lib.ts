// Round 2 of the puzzle-twist gallery draws every frame on TODAY's live board: the real puzzle screen from the dev
// server (the game's fixed intro example, played with real taps), with the twist added as an overlay layer in the
// same style, and the #739 option B header laid over the live header (both are 52 px tall).
// Nothing here changes the app: the overlay is injected into the page only for the screenshot.
//
//   bun docs/mockups/puzzle-twists-dec-2026/source/live/run.ts <game…>   (needs `bun x vite dev --port 5190`)
import type { Page } from "playwright";

import { practiceGameUrl } from "../../../../../scripts/practice-side-lib";
import { exampleFor } from "../../../../../scripts/shots/examples";
import type { PuzzleType } from "../../../../../src/lib/duel/types";

export const ORIGIN = process.env.TWIST_ORIGIN ?? "http://127.0.0.1:5190";

/** Header and finish state for one frame (the kit's #739 B header reads these). */
export interface Hud {
  secondsLeft?: number;
  score?: { label: string; value: string | number };
  race?: { me: number; rivals: number[] };
}

export interface Ctx {
  page: Page;
  /** The intro example the page shows, solution included (scripts/shots/examples.ts). */
  puzzle: any;
  W: number;
  H: number;
  wait: (ms: number) => Promise<void>;
  /** Runs `fn` in the page with the overlay toolkit `tw` (see TOOLKIT below). */
  draw: <A>(fn: (tw: any, arg: A) => void, arg?: A) => Promise<void>;
}

export interface Reveal {
  score: number;
  tier: string;
  detail: string;
  summary: string[];
  legend: string[];
  clock?: string;
  third?: string;
  foot?: string;
  /** Selector of the live element shown as the reveal's board (default the game arena). */
  board?: string;
}

export interface Frame {
  id: string;
  title: string;
  hud?: Hud;
  /** Real inputs on the live board. */
  play?: (ctx: Ctx) => Promise<void>;
  /** The twist's overlay, drawn after play. */
  overlay?: (ctx: Ctx) => Promise<void>;
  finish?: "win" | "loss";
  /** The board the finish edge goes round (default the game arena). */
  edge?: string;
  toast?: { text: string; tone?: "good" | "bad" };
  /** Draw this frame as the #745 B answer reveal, with the live board (after play and overlay) as its board. */
  reveal?: Reveal;
}

export interface Game {
  id: PuzzleType;
  name: string;
  category: "number" | "pattern" | "logic" | "attention" | "word";
  clock: number;
  best?: number;
  twist: string;
  frames: Frame[];
}

const SEED_RANDOM = `(() => {
  let s = 20261013 >>> 0;
  Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { localStorage.setItem("duelz-arrow-control", "arrows"); } catch { /* ignore */ }
})();`;

/** A server function's name from its URL (base64 in the path), as scripts/shots/capture.ts reads it. */
function fnName(url: string): string {
  const id = url.split("/_serverFn/")[1]?.split("?")[0] ?? "";
  try {
    return Buffer.from(decodeURIComponent(id), "base64").toString("utf8");
  } catch {
    return id;
  }
}

/** Opens the game's practice round on its fixed intro example, exactly as scripts/shots/capture.ts does, and presses Ready. */
export async function openGame(browser: import("playwright").Browser, game: PuzzleType, W: number, H: number, clock = true) {
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  await context.addInitScript(SEED_RANDOM);
  const page = await context.newPage();
  if (clock) await page.clock.install();
  await page.route("**/_serverFn/**", async (route) => {
    const body = route.request().postData() ?? "";
    const name = fnName(route.request().url());
    if (/practiceGenerate/.test(name))
      return route.continue({
        postData: body.replace(/("k":\["type","example"\],"v":\[\{"t":1,"s":"\w+"\},)\{"t":2,"s":3\}/, '$1{"t":2,"s":2}'),
      });
    if (/practiceGrade/.test(name)) await new Promise((r) => setTimeout(r, 60_000)); // keep the board up
    return route.continue();
  });
  await page.goto(practiceGameUrl(ORIGIN, game), { waitUntil: "domcontentloaded" });
  const ready = page.getByRole("button", { name: /^Ready/ }).first();
  await ready.waitFor({ timeout: 150_000 });
  if (clock) await page.clock.runFor(500);
  await ready.click();
  await page.locator("[data-game-stage]").first().waitFor({ timeout: 30_000 });
  if (clock) await page.clock.runFor(1500);
  else await page.waitForTimeout(1500);
  await page.addStyleTag({ content: "*,*::before,*::after{animation-play-state:paused!important;caret-color:transparent!important}" }).catch(() => {});
  return { page, context, puzzle: exampleFor(game) };
}

/**
 * The overlay toolkit, installed in the page as window.__tw. Everything it draws sits in one shadow root (so the
 * app's styles never touch it and its styles never touch the app), fixed over the viewport, ignoring pointer events.
 *   tw.rect(sel, i=0)            the element's box {x,y,w,h,cx,cy}
 *   tw.cell(sel, col,row,cols,rows) a grid cell's box inside sel
 *   tw.add(html)                 adds markup (position it with style="left:…;top:…")
 *   tw.css(text)                 adds styles to the overlay
 *   tw.edge(sel, "win"|"loss")   the finish edge round the element
 *   tw.toast(text, tone, sel)    a toast on the board's lower edge
 *   tw.dim(sel, amount)          dims a live element (e.g. a spent row)
 * Overlay classes ready to use (today's materials): .tw-badge (gold brass chip), .tw-chip (dark chip), .tw-lock,
 * .tw-line (svg stroke helper), .tw-gold / .tw-red text, .tw-note (caption pill). Mark tap targets with data-hit.
 */
export const TOOLKIT = String.raw`
(() => {
  if (window.__tw) return;
  const host = document.createElement("div");
  host.id = "tw-host";
  host.style.cssText = "position:fixed;inset:0;z-index:2147483000;pointer-events:none";
  document.documentElement.appendChild(host);
  const root = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = ${"`"}
    @font-face{font-family:Archivo;src:url(/fonts/archivo-var-latin.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%}
    *{box-sizing:border-box}
    .tw{position:absolute;font-family:Archivo,system-ui,sans-serif;line-height:1.15;color:#F2F5FF;-webkit-font-smoothing:antialiased}
    .tw-badge{display:flex;align-items:center;justify-content:center;gap:4px;min-width:30px;height:30px;padding:0 8px;border-radius:15px;
      font-weight:900;font-size:15px;color:#2B1E06;background:radial-gradient(circle at 35% 30%,#FFF1C2,#E2C07A 55%,#A87F35);
      border:1.5px solid #6B4E1C;box-shadow:0 2px 0 #00000070,inset 0 1px 0 #ffffff80;font-variant-numeric:tabular-nums}
    .tw-chip{display:flex;align-items:center;justify-content:center;gap:5px;height:28px;padding:0 10px;border-radius:14px;
      font-weight:800;font-size:13px;color:#F2F5FF;background:#0B1020E6;border:1.5px solid #ffffff30;box-shadow:0 2px 6px #00000080;white-space:nowrap}
    .tw-chip.gold{border-color:#E2C07A;color:#F7DFA0}.tw-chip.red{border-color:#E5484D;color:#FFB3BE}.tw-chip.teal{border-color:#2ED3B7;color:#9FF3E2}
    .tw-note{display:flex;align-items:center;justify-content:center;min-height:30px;padding:5px 12px;border-radius:10px;font-weight:700;font-size:13px;
      background:#0B1020F0;border:1px solid #ffffff2a;text-align:center;box-shadow:0 4px 14px #000000a0}
    .tw-note.good{border-color:#E2C07A;color:#F7DFA0}.tw-note.bad{border-color:#E5484D;color:#FFB3BE}
    .tw-gold{color:#E2C07A}.tw-red{color:#FF7A85}
    .tw-edge{border-radius:16px;border:3px solid #E2C07A;box-shadow:0 0 0 1px #00000060,0 0 22px #E2C07A88,inset 0 0 18px #E2C07A44}
    .tw-edge.loss{border-color:#E5243F;box-shadow:0 0 0 1px #00000060,0 0 16px #E5243F66;background:#00000026}
    .tw-svg{position:absolute;left:0;top:0;overflow:visible}
    .tw-hd{position:absolute;left:0;top:0;right:0;height:52px}
  ${"`"};
  root.appendChild(style);
  const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2, r: r.right, b: r.bottom }; };
  const q = (sel, i = 0) => { const els = typeof sel === "string" ? document.querySelectorAll(sel) : [sel]; const el = els[i < 0 ? els.length + i : i]; if (!el) throw new Error("tw: no element " + sel + " #" + i); return el; };
  window.__tw = {
    root,
    rect: (sel, i = 0) => box(q(sel, i)),
    all: (sel) => [...document.querySelectorAll(sel)].map(box),
    cell(sel, col, row, cols, rows) { const b = box(q(sel)); const w = b.w / cols, h = b.h / rows; return { x: b.x + col * w, y: b.y + row * h, w, h, cx: b.x + (col + .5) * w, cy: b.y + (row + .5) * h }; },
    add(html) { const t = document.createElement("template"); t.innerHTML = html.trim(); const nodes = [...t.content.childNodes]; for (const n of nodes) { if (n.nodeType === 1 && !n.classList.contains("tw")) n.classList.add("tw"); root.appendChild(n); } return nodes[0]; },
    css(text) { const s = document.createElement("style"); s.textContent = text; root.appendChild(s); },
    edge(sel, kind) { const b = box(q(sel)); this.add('<div class="tw-edge ' + (kind === "loss" ? "loss" : "") + '" style="left:' + (b.x - 4) + 'px;top:' + (b.y - 4) + 'px;width:' + (b.w + 8) + 'px;height:' + (b.h + 8) + 'px"></div>'); },
    toast(text, tone, sel) { const b = box(q(sel || "[data-game-arena]")); const n = this.add('<div class="tw-note ' + (tone || "") + '" style="left:' + b.cx + 'px;top:' + (b.b - 44) + 'px;transform:translateX(-50%);white-space:nowrap">' + text + '</div>'); return n; },
    dim(sel, amount = .45, i = 0) { q(sel, i).style.opacity = String(amount); },
    svg(inner) { return this.add('<svg class="tw-svg" width="' + innerWidth + '" height="' + innerHeight + '" viewBox="0 0 ' + innerWidth + ' ' + innerHeight + '">' + inner + '</svg>'); },
  };
})();`;

/** Checks the overlay and the kit header: text ≥ 10 px, no "…", tap targets ≥ 44 px, nothing past the screen. */
export const CHECK = () => {
  const out: string[] = [];
  const host = document.getElementById("tw-host");
  const root = host?.shadowRoot;
  if (!root) return out;
  const W = innerWidth, H = innerHeight;
  for (const el of root.querySelectorAll("*")) {
    if (el.tagName === "STYLE") continue;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
    if (own) {
      const t = el.textContent!;
      if (t.includes("…") || t.includes("...")) out.push(`ellipsis: ${t.slice(0, 40)}`);
      let px: number;
      if (el instanceof SVGElement) {
        const fs = parseFloat(getComputedStyle(el).fontSize);
        const m = (el as SVGGraphicsElement).getScreenCTM()!;
        px = fs * Math.hypot(m.a, m.b);
      } else px = parseFloat(getComputedStyle(el).fontSize);
      if (px < 9.95) out.push(`small text ${px.toFixed(1)}px: ${t.trim().slice(0, 30)}`);
      const r = el.getBoundingClientRect();
      if (r.width && (r.right > W + 0.5 || r.left < -0.5 || r.bottom > H + 0.5)) out.push(`off screen: ${t.trim().slice(0, 30)}`);
    }
  }
  for (const el of root.querySelectorAll("[data-hit]")) {
    const r = el.getBoundingClientRect();
    if (r.width < 43.5 || r.height < 43.5) out.push(`target ${r.width.toFixed(0)}×${r.height.toFixed(0)}: ${el.textContent!.trim().slice(0, 20)}`);
  }
  return out;
};
