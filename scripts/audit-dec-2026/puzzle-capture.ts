/**
 * Game screenshot audit, Dec 2026 (report only): every live puzzle (and the engine games Bonk, Tenfall, Pull! and
 * Minefield) at every level it offers, at 375x667 and 390x844, DPR 2. One frame per game, level and size: the round
 * as dealt, board untouched, the clock running (a regular practice deal at the chosen level, so the level's own board
 * is on screen: the capture drivers in scripts/shots/drivers/ are written for the Normal intro example and cannot
 * play another level's deal). Measured from the DOM in the same page:
 *   - board box: src/lib/boardBox.ts (what frame-probe.ts measures), as a share of the screen's width and height;
 *   - smallest cell or tile: the largest group of six or more same-sized squarish elements inside the arena (a DOM
 *     heuristic; null for a canvas board or one with no such group);
 *   - empty space above and below the board in the play region (the nearest control or the region's edge, as
 *     capture.ts's measureBoard), plus the tray's gaps where a tray draws (frame-probe.ts);
 *   - scrolling and cut-off: the page or an inner box scrolls, a game-column element reaches past the screen, the
 *     board's own box reaches past the screen, header and goal text cut off (frame-probe.ts's list).
 * A design tool, not a check.
 *
 *   bun scripts/audit-dec-2026/puzzle-capture.ts [games…] [--levels=easy,normal,hard,expert] [--sizes=375x667,390x844]
 *       [--url=<origin>] [--out=.shots/game-audit-dec-2026] [--jobs=3]
 *
 * Frames: <out>/puzzles/<category>/<game>-<level>-<w>x<h>.png; <out>/puzzle-report.json (merged across runs).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { Browser } from "playwright";

import { boardBox } from "../../src/lib/boardBox";
import { gameDisplayName } from "../../src/lib/duel/gameNames";
import { levelsOf } from "../../src/lib/levels/gameLevels";
import { puzzleDef } from "../../src/lib/duel/registry";
import type { PuzzleType } from "../../src/lib/duel/types";
import { ARCADE_GAMES } from "./arcade-capture";
import { ACTIVE_PUZZLE_TYPES } from "../../src/lib/duel/registry";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const CHROMIUM = process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium";
const OUT = opt("out") ?? ".shots/game-audit-dec-2026";
const JOBS = Number(opt("jobs") ?? 3);
const ORIGIN = (opt("url") ?? "http://127.0.0.1:5191").replace(/\/$/, "");
const SIZES = (opt("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const ONLY_LEVELS = opt("levels")?.split(",");
const BOARD_BOX = boardBox.toString();

export const PUZZLE_GAMES: PuzzleType[] = ACTIVE_PUZZLE_TYPES.filter((t) => !ARCADE_GAMES.includes(t));

const SEED_RANDOM = `(() => {
  let s = 20261013 >>> 0;
  Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { localStorage.setItem("duelz-arrow-control", "arrows"); } catch { /* ignore */ }
})();`;

export interface Figures {
  viewport: { w: number; h: number };
  /** The board: the arena's box (boardBox) or, where that is a small part of the play area (Nucleus' dial is not in it), the play area. */
  board: { x: number; y: number; w: number; h: number } | null;
  boardFrom: "arena" | "play area" | null;
  /** The arena's own box and the play area (everything in the stage but its controls, capture.ts's measurePlay). */
  arena: { x: number; y: number; w: number; h: number } | null;
  play: { x: number; y: number; w: number; h: number } | null;
  boardHShare: number | null;
  boardWShare: number | null;
  cell: number | null;
  cellN: number;
  cellKind: string;
  /** Region-relative gaps (capture.ts's measureBoard): the board to the play region's top / the nearest control below. */
  above: number | null;
  below: number | null;
  belowTo: string;
  /** Empty vertical space on the whole screen above and below the board: the screen's length there less what any visible content covers. */
  emptyAbove: number | null;
  emptyBelow: number | null;
  /** The gap between the board and the nearest content above and below it. */
  nearAbove: number | null;
  nearBelow: number | null;
  tray: { above: number; below: number } | null;
  scrolls: string[];
  cut: string[];
}

/** Runs in the page. */
function measurePage(src: string): Promise<Figures> {
  const measure = new Function(`return ${src}`)() as (a: Element) => { left: number; top: number; right: number; bottom: number };
  const round = (r: { left: number; top: number; right: number; bottom: number }) => ({ x: +r.left.toFixed(1), y: +r.top.toFixed(1), w: +(r.right - r.left).toFixed(1), h: +(r.bottom - r.top).toFixed(1) });
  const out: Figures = {
    viewport: { w: innerWidth, h: innerHeight },
    board: null,
    boardFrom: null,
    arena: null,
    play: null,
    boardHShare: null,
    boardWShare: null,
    cell: null,
    cellN: 0,
    cellKind: "none",
    above: null,
    below: null,
    belowTo: "",
    emptyAbove: null,
    emptyBelow: null,
    nearAbove: null,
    nearBelow: null,
    tray: null,
    scrolls: [],
    cut: [],
  };
  const arena = document.querySelector<HTMLElement>("[data-game-stage] [data-game-arena]");
  const stageEl = document.querySelector<HTMLElement>("[data-game-stage]");
  /** Painted bounds of the stage but its controls (capture.ts's measurePlay, without the gaps). */
  const playBox = () => {
    if (!stageEl) return null;
    const controls = Array.from(stageEl.querySelectorAll("[data-game-controls]"));
    const isControl = (el: Element) => controls.some((c) => c === el || c.contains(el));
    const shapes = new Set(["path", "rect", "circle", "ellipse", "line", "polyline", "polygon", "text", "image", "use", "CANVAS", "IMG"]);
    let top = Infinity, bottom = -Infinity, left = Infinity, right = -Infinity;
    for (const el of Array.from(stageEl.querySelectorAll("*"))) {
      if (isControl(el)) continue;
      const cs = getComputedStyle(el);
      if (cs.position === "fixed" || cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
      const b = el.getBoundingClientRect();
      if (b.width < 1 || b.height < 1) continue;
      const bgOn = (cs.backgroundColor && !/rgba\(.*,\s*0\)$/.test(cs.backgroundColor) && cs.backgroundColor !== "transparent") || cs.backgroundImage !== "none";
      const border = parseFloat(cs.borderTopWidth) > 0 && !/rgba\(.*,\s*0\)$/.test(cs.borderTopColor);
      const leafText = el.children.length === 0 && (el.textContent || "").trim().length > 0;
      if (!(bgOn || border || leafText || shapes.has(el.tagName))) continue;
      top = Math.min(top, b.top);
      bottom = Math.max(bottom, b.bottom);
      left = Math.min(left, b.left);
      right = Math.max(right, b.right);
    }
    return Number.isFinite(top) ? round({ left: Math.max(0, left), top, right: Math.min(innerWidth, right), bottom }) : null;
  };
  const settle = async () => {
    if (!arena) return;
    out.board = round(measure(arena));
    for (let i = 0; i < 16; i++) {
      await new Promise((done) => setTimeout(done, 350));
      const next = round(measure(arena));
      const same = (["x", "y", "w", "h"] as const).every((k) => Math.abs(next[k] - out.board![k]) < 0.5);
      out.board = next;
      if (same) break;
    }
  };
  return settle().then(() => {
    if (arena && out.board) {
      const ar = arena.getBoundingClientRect();
      out.arena = round({ left: ar.left, top: ar.top, right: ar.right, bottom: ar.bottom });
      out.play = playBox();
      out.boardFrom = "arena";
      let cellRoot: Element = arena;
      // The arena is a small part of the play area (Nucleus: the found-words strip; the letter dial is outside it): the play area is the board.
      if (out.play && out.board.w * out.board.h < 0.5 * out.play.w * out.play.h) {
        out.board = out.play;
        out.boardFrom = "play area";
        if (stageEl) cellRoot = stageEl;
      }
      out.boardHShare = +(out.board.h / innerHeight).toFixed(3);
      out.boardWShare = +(out.board.w / innerWidth).toFixed(3);
      // Cells: the largest group of >= 6 same-sized squarish visible elements inside the arena.
      const groups = new Map<string, { n: number; min: number; area: number; kind: string }>();
      for (const el of Array.from(cellRoot.querySelectorAll("*"))) {
        if (el.closest("[data-game-controls]")) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 6 || r.height < 6 || r.width > 170 || r.height > 170) continue;
        const ratio = r.width / r.height;
        if (ratio < 0.4 || ratio > 2.5) continue;
        const cr = cellRoot.getBoundingClientRect();
        if (r.left < cr.left - 1 || r.right > cr.right + 1 || r.top < cr.top - 1 || r.bottom > cr.bottom + 1) continue;
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
        const key = `${el.tagName}|${Math.round(r.width / 2)}|${Math.round(r.height / 2)}`;
        const g = groups.get(key) ?? { n: 0, min: Infinity, area: 0, kind: el.tagName.toLowerCase() };
        g.n += 1;
        g.min = Math.min(g.min, r.width, r.height);
        g.area += r.width * r.height;
        groups.set(key, g);
      }
      let best: { n: number; min: number; area: number; kind: string } | null = null;
      for (const g of groups.values()) if (g.n >= 6 && (!best || g.area > best.area)) best = g;
      if (best) {
        out.cell = Math.floor(best.min * 10) / 10;
        out.cellN = best.n;
        out.cellKind = best.kind;
      } else if (cellRoot.querySelector("canvas")) out.cellKind = "canvas";
      // Gaps in the play region: board to the region's top and to the nearest control (or the region's bottom).
      const region = document.querySelector("[data-game-region]");
      if (region) {
        const rb = region.getBoundingClientRect();
        const controls = Array.from(region.querySelectorAll("[data-game-controls]"))
          .map((c) => c.getBoundingClientRect())
          .filter((c) => c.height > 0 && c.top >= out.board!.y + out.board!.h - 2)
          .sort((a, b) => a.top - b.top)[0];
        out.above = Math.round(out.board.y - rb.top);
        out.below = Math.round((controls ? controls.top : rb.bottom) - (out.board.y + out.board.h));
        out.belowTo = controls ? "controls" : "region bottom";
      }
      // Empty vertical space on the screen: content = visible leaf elements (text, controls, images, svg, canvas) outside the arena.
      const content: [number, number][] = [];
      for (const el of Array.from(document.body.querySelectorAll("*"))) {
        if (arena.contains(el) || el.contains(arena)) continue;
        if (out.boardFrom === "play area" && out.play) {
          const q = el.getBoundingClientRect();
          if (q.top >= out.play.y - 1 && q.bottom <= out.play.y + out.play.h + 1 && q.left >= out.play.x - 1 && q.right <= out.play.x + out.play.w + 1) continue;
        }
        if (el.closest(".fx-layer, .screen-background, [aria-hidden='true'], [data-radix-popper-content-wrapper], [data-celebration-layer], script, style")) continue;
        const tag = el.tagName;
        const hasText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.textContent ?? "").trim() !== "");
        const leaf = el.children.length === 0 || /^(BUTTON|svg|IMG|CANVAS|INPUT)$/i.test(tag);
        if (!(leaf && (hasText || /^(BUTTON|svg|IMG|CANVAS|INPUT)$/i.test(tag) || el.getAttribute("role") === "progressbar"))) continue;
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2 || r.width > innerWidth * 1.5) continue;
        content.push([r.top, r.bottom]);
      }
      const covered = (lo: number, hi: number) => {
        const parts = content.map(([a, b]) => [Math.max(a, lo), Math.min(b, hi)] as [number, number]).filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
        let total = 0;
        let end = -Infinity;
        for (const [a, b] of parts) {
          if (b <= end) continue;
          total += b - Math.max(a, end);
          end = b;
        }
        return total;
      };
      const top = out.board.y;
      const bottom = out.board.y + out.board.h;
      out.emptyAbove = Math.round(top - covered(0, top));
      out.emptyBelow = Math.round(innerHeight - bottom - covered(bottom, innerHeight));
      const ends = content.map(([, b]) => b).filter((b) => b <= top + 1);
      const starts = content.map(([a]) => a).filter((a) => a >= bottom - 1);
      out.nearAbove = Math.round(top - (ends.length ? Math.max(...ends) : 0));
      out.nearBelow = Math.round((starts.length ? Math.min(...starts) : innerHeight) - bottom);
      const tray = document.querySelector("[data-game-tray]");
      if (tray && getComputedStyle(tray).display !== "none") {
        const t = tray.getBoundingClientRect();
        out.tray = { above: Math.round(out.board.y - t.top), below: Math.round(t.bottom - (out.board.y + out.board.h)) };
      }
      // The board's own box past the screen.
      if (ar.left < -1 || ar.right > innerWidth + 1 || ar.bottom > innerHeight + 1) out.cut.push(`arena ${Math.round(ar.left)}..${Math.round(ar.right)} / bottom ${Math.round(ar.bottom)}`);
    }
    const label = (el: Element) => `${el.tagName.toLowerCase()}${el.getAttribute("aria-label") ? `[${el.getAttribute("aria-label")}]` : ""}${(el.textContent ?? "").trim() ? ` "${(el.textContent ?? "").trim().slice(0, 18)}"` : ""}`;
    for (const sel of [".game-frame-name", ".game-frame-context-text", ".game-goal-text", ".game-goal-progress", ".game-frame-score-value", ".game-frame-score-note", ".game-frame-score-label"])
      for (const el of document.querySelectorAll<HTMLElement>(sel))
        if (el.scrollWidth > el.clientWidth + 0.5 || el.scrollHeight > el.clientHeight + 1) out.cut.push(`text ${sel} "${(el.textContent ?? "").slice(0, 30)}"`);
    for (const el of document.querySelectorAll<HTMLElement>("[data-game-column] *")) {
      const b = el.getBoundingClientRect();
      if (b.width < 2 || b.height < 2 || getComputedStyle(el).visibility === "hidden") continue;
      if (el.closest(".fx-layer, [data-radix-popper-content-wrapper]")) continue;
      if (b.left < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1) out.cut.push(`past screen ${label(el)} ${Math.round(b.left)}..${Math.round(b.right)} / ${Math.round(b.bottom)}`);
    }
    out.cut = [...new Set(out.cut)].slice(0, 6);
    const doc = document.scrollingElement as HTMLElement;
    if (doc.scrollHeight > innerHeight + 1) out.scrolls.push(`page ${doc.scrollHeight} > ${innerHeight}`);
    for (const el of document.querySelectorAll<HTMLElement>("[data-game-column], [data-game-column] *, [data-game-region], [data-game-region] *")) {
      const cs = getComputedStyle(el);
      if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2 && el.clientHeight > 0) out.scrolls.push(`${label(el).slice(0, 40)} ${el.scrollHeight} > ${el.clientHeight}`);
    }
    out.scrolls = [...new Set(out.scrolls)].slice(0, 4);
    return out;
  });
}

function serverFnName(url: string): string {
  const id = url.split("/_serverFn/")[1]?.split("?")[0] ?? "";
  try {
    return Buffer.from(decodeURIComponent(id), "base64").toString("utf8");
  } catch {
    return id;
  }
}

async function frame(browser: Browser, game: PuzzleType, level: string, [w, h]: [number, number]) {
  const category = puzzleDef(game).category;
  const dir = join(OUT, "puzzles", category);
  mkdirSync(dir, { recursive: true });
  const path = join(dir, `${game}-${level}-${w}x${h}.png`);
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await context.addInitScript(SEED_RANDOM);
  await context.addInitScript((value) => {
    try {
      localStorage.setItem("duelz-levels:v1", JSON.stringify(value));
    } catch {
      /* ignore */
    }
  }, { catalogue: "normal", games: { [game]: level } });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e.message ?? e).split("\n")[0]!));
  let dealt = "";
  page.on("response", async (res) => {
    if (/practiceGenerate/.test(serverFnName(res.url()))) dealt = await res.text().catch(() => "");
  });
  try {
    await page.goto(`${ORIGIN}/practice?game=${encodeURIComponent(game)}`, { waitUntil: "domcontentloaded", timeout: 120_000 });
    const ready = page.getByRole("button", { name: /^Ready/ }).first();
    await ready.waitFor({ timeout: 150_000 });
    await page.waitForTimeout(500);
    await ready.click();
    await page.locator("[data-game-stage]").first().waitFor({ timeout: 60_000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(900);
    const figures = await page.evaluate(measurePage, BOARD_BOX);
    await page.screenshot({ path });
    // The level the server dealt: a non-Normal deal names it (checked on the response text).
    const levelSeen = level === "normal" ? !/"level"/.test(dealt) || /"level"[^]{0,20}"normal"/.test(dealt) : dealt.includes(`"${level}"`);
    return { ok: true as const, figures, levelSeen, pageErrors: errors.length ? [...new Set(errors)].slice(0, 3) : undefined };
  } catch (error) {
    await page.screenshot({ path: path.replace(/\.png$/, "-error.png") }).catch(() => {});
    return { ok: false as const, error: String((error as Error).message ?? error).split("\n")[0] };
  } finally {
    await context.close();
  }
}

async function main() {
  if (!existsSync(CHROMIUM)) throw new Error(`no Chromium at ${CHROMIUM}`);
  const named = args.filter((a) => !a.startsWith("--")) as PuzzleType[];
  const games = named.length ? named : PUZZLE_GAMES;
  mkdirSync(OUT, { recursive: true });
  const reportPath = join(OUT, "puzzle-report.json");
  const report: Record<string, unknown> = existsSync(reportPath) ? JSON.parse(readFileSync(reportPath, "utf8")) : {};
  const jobs: { game: PuzzleType; level: string; size: [number, number] }[] = [];
  for (const game of games)
    for (const level of levelsOf(game))
      if (!ONLY_LEVELS || ONLY_LEVELS.includes(level)) for (const size of SIZES) jobs.push({ game, level, size });
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ executablePath: CHROMIUM });
  const worker = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const key = `${job.game}|${job.level}|${job.size.join("x")}`;
      let r = await frame(browser, job.game, job.level, job.size);
      if (!r.ok) r = await frame(browser, job.game, job.level, job.size); // one retry on a load failure
      report[key] = { name: gameDisplayName(job.game), category: puzzleDef(job.game).category, level: job.level, size: job.size.join("x"), ...r };
      writeFileSync(reportPath, JSON.stringify(report, null, 1));
      const f = r.ok ? r.figures : null;
      console.log(`${key}: ${r.ok ? `board ${f?.board?.w}x${f?.board?.h} (${f?.boardHShare}) cell ${f?.cell} empty ${f?.emptyAbove}/${f?.emptyBelow} near ${f?.nearAbove}/${f?.nearBelow} level ${r.levelSeen ? "ok" : "NOT SEEN"}${f?.scrolls.length ? ` SCROLL ${f.scrolls[0]}` : ""}${f?.cut.length ? ` CUT ${f.cut[0]}` : ""}` : `ERROR ${r.error}`}`);
    }
  };
  try {
    await Promise.all(Array.from({ length: JOBS }, worker));
  } finally {
    await browser.close();
  }
}

if (import.meta.main) await main();
