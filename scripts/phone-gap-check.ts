/**
 * The phone gap (phase 2 step 4 pass 3, 15 Nov 2026; polish-layout/game-fx.css "2d. phones: no dead band"), changed by
 * the puzzle frame (the game redesign's foundation, 14 Dec 2026, Joe's six signed-off galleries): the controls stay
 * together at the bottom in thumb reach, and the board is centred between the frame's figure slot (or the play space's
 * top) and the controls, so the spare height splits evenly above and below it instead of all above it. The status
 * panel (15 Nov 2026) is now the frame's figure slot (puzzle-frame-check proves its place and that no figure shows
 * twice). Headless Chromium, practice rounds of grid, word keypad, number pad and drag games, each drawn at 360×780,
 * 375×812, 390×844 and 430×932 (touch). Fails unless, for each game and size:
 *  - the board (its tray, GameFrame useBoardTray) is placed, inside the game region, and never under the controls;
 *  - the lowest control ends within 40 px of the screen's bottom (in thumb reach; bottom-clearance-check keeps its
 *    12 px floor);
 *  - (Joe, 14 Dec 2026) the board's group (puzzle-frame-lib: what the stage draws above its controls, and the tray) is
 *    centred between the slot's foot (or the play space's top) and the controls: the two gaps within 24 px, unless the
 *    board fills its space, or its signed picture puts it elsewhere: then it stands at its signed place (signed-places.ts);
 *  - the figure slot, where it shows, covers nothing the stage draws and shows exactly the board's own figures (its
 *    goal progress and the status pills it carries, less a pill that repeats the progress).
 *
 *   bun scripts/phone-gap-check.ts [game ids…]
 */
import { existsSync } from "node:fs";
import type { Browser } from "playwright";

import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { probeFrame } from "./puzzle-frame-lib";
import { signedPlace } from "./signed-places";
import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "./theme-screens";

/** Grid, word keypad, number pad, drag, and two with no controls below the board. */
const GAMES = [
  "sudoku",
  "unblock",
  "kakuro",
  "fillomino",
  "wordhunt",
  "strikeout",
  "wordslide",
  "swapword",
  "target",
  "numpyramid",
  "checkout",
  "tubes",
  "tilegrid",
  "flood",
  "nonogram",
  "flow",
];
const SIZES: [number, number][] = [
  [360, 780],
  [375, 812],
  [390, 844],
  [430, 932],
];
/** Games whose signed picture has no board tray: the tray's own lines give way to the board's signed place (signed-places.ts). */
const NO_TRAY = ["unblock"];
/** Games whose signed December 2026 picture drops the old tray and its figure slot (approved 24 Dec 2026), each with its
    reason. Left out for them: the centring, the old slot's figures and Forage's old trace row. Checked in their place: where
    the board sits and how far its controls end above the bottom (signed-places.ts), and the signed count at the top starts as `count` says (null: the picture has none). The bottom of the screen is as for every game. */
const SIGNED_LAYOUT: Record<string, { why: string; count: string | null }> = {
  wordslide: { why: "docs/design/signed-dec-2026/wordslide/look/sheet.png: the count stands on the ground and the reels run from it to the buttons", count: "Moves 0 Par 6 Padlocks left 2" },
  strikeout: { why: "docs/design/signed-dec-2026/strikeout/look/sheet.png: the strikes are lamps over the words, with no figure slot", count: "12" },
  swapword: { why: "docs/design/signed-dec-2026/swapword/look/sheet.png: the count stands on the ground and the tiles run from it to the foot", count: "Swaps left 23 Par 11" },
  tilegrid: { why: "docs/design/signed-dec-2026/tilegrid/look/sheet.png: the plank carries the board and the rack, with no figures at all", count: null },
  wordhunt: { why: "docs/design/signed-dec-2026/wordhunt/look/sheet.png: the target's line replaces the figure slot, the plaque the trace row", count: "Points 0 / 70" },
};
const MAX_BAND = 24;
const MAX_FOOT = 40;
/**
 * Two signed December 2026 looks stand where their own pictures put them, agreed figures for those two games only (Joe's
 * adviser, 24 Dec 2026), read off the signed pictures (claude/signed-pack-dec24, <id>/look/) in CSS px, within SIGNED_PX.
 *  - Forage's word plaque: 252 px wide, centred, its top at 578 of 667 and 737 of 844, on the line between at other heights.
 *  - Exact's target plate: 8 px from each side; at 390×844 its top at 61 and 159 px tall.
 */
const SIGNED_PX = 1;
const foragePlaqueTop = (h: number) => 578 + ((h - 667) * (737 - 578)) / (844 - 667);

const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const games = only.length ? only : GAMES;
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}

interface Seen {
  region: { top: number; bottom: number } | null;
  tray: { top: number; bottom: number } | null;
  dockTop: number | null;
  dockBottom: number | null;
  /** The foot of the lowest thing drawn in the stage (a status row under a board with no controls). */
  stageFoot: number | null;
  /** The phone's status panel (15 Nov 2026): its box, what in the stage it covers, its figures and the board's own. */
  panel: { top: number; bottom: number; left: number; right: number } | null;
  panelCovers: string[];
  panelFigures: string[];
  /** The slot holds a stage's own figure (useFrameFigure), not the board's progress. */
  panelOwn: boolean;
  boardFigures: string[];
  /** The free height above the first thing the stage draws (the status pills aside), from the region's top. */
  free: number;
  slotBottom: number | null;
  /** The largest empty band between the board's foot and the dock. */
  band: number;
  inner: number;
}

function probe(): Seen {
  const panelProbe = () => {
    const region = document.querySelector("[data-game-region]");
    const regionTop = region ? region.getBoundingClientRect().top : 0;
    const panelEl = document.querySelector(".figure-slot:not([hidden])");
    const p = panelEl ? panelEl.getBoundingClientRect() : null;
    const leaves = [...document.querySelectorAll<HTMLElement>("[data-game-stage] *")].filter((el) => {
      if (el.closest("[data-hud-pills]")) return false;
      const s = getComputedStyle(el);
      if (s.visibility === "hidden" || s.display === "none" || Number(s.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && (el.children.length === 0 || el instanceof HTMLCanvasElement || el instanceof HTMLButtonElement);
    });
    // The board's tray (its plate) counts as drawn: a board that fills the column from the top leaves no space above.
    const plate = document.querySelector("[data-game-tray][data-placed]");
    const plateTop = plate && plate.getBoundingClientRect().width > 0 ? plate.getBoundingClientRect().top - regionTop : Infinity;
    const free = Math.min(plateTop, ...leaves.map((el) => el.getBoundingClientRect().top - regionTop)) - 8;
    const covers = p
      ? leaves
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.left < p.right - 0.5 && p.left < r.right - 0.5 && r.top < p.bottom - 0.5 && p.top < r.bottom - 0.5;
          })
          .map((el) => (el.getAttribute("aria-label") ?? el.textContent ?? el.tagName).trim().slice(0, 24) || el.tagName)
      : [];
    const values = (root: Element | null, sel: string) => (root ? [...root.querySelectorAll(sel)].map((e) => (e.textContent ?? "").trim()) : []);
    const progress = (document.querySelector("[data-goal-progress]")?.textContent ?? "").trim();
    return {
      panel: p ? { top: p.top, bottom: p.bottom, left: p.left, right: p.right } : null,
      panelCovers: covers,
      panelFigures: values(panelEl, "[data-figure-value]"),
      panelOwn: Boolean(panelEl?.querySelector("[data-figure-own]")),
      // The board's figures the panel carries: the goal's progress, and the status pills when they sit above the board
    // (mirrored, hidden there); pills under the board stay visible on it and are not repeated.
    boardFigures: (() => {
      const digits = (t: string) => t.replace(/[^0-9/]/g, "");
      const pills = [...document.querySelectorAll("[data-game-stage] [data-hud-pills][data-phone-mirrored] .hud-pill-value")].map((e) => (e.textContent ?? "").trim());
      return [...(progress ? [progress] : []), ...pills.filter((v) => !progress || digits(v) !== digits(progress))];
    })(),
      slotBottom: p ? p.bottom : null,
      free: Number.isFinite(free) ? free : 0,
    };
  };

  const rect = (el: Element | null) => (el ? el.getBoundingClientRect() : null);
  const region = rect(document.querySelector("[data-game-region]"));
  const plate = document.querySelector("[data-game-tray][data-placed]");
  const reserve = document.querySelector("[data-figure-reserve]");
  const tray = reserve && plate && getComputedStyle(plate).display === "none"
    ? rect(reserve.querySelector(".word-confirmation-board") ?? reserve.querySelector("[data-game-arena]"))
    : rect(plate);
  const controls = [...document.querySelectorAll("[data-game-stage] [data-game-controls]")]
    .map((e) => e.getBoundingClientRect())
    .filter((b) => b.height > 0 && b.width > 0);
  const below = tray ? controls.filter((b) => b.top >= tray.bottom - 2) : controls;
  const dockTop = below.length ? Math.min(...below.map((b) => b.top)) : null;
  const dockBottom = below.length ? Math.max(...below.map((b) => b.bottom)) : null;
  const drawn = [...document.querySelectorAll<HTMLElement>("[data-game-stage] *")]
    .filter((el) => {
      const s = getComputedStyle(el);
      return s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0;
    })
    .map((el) => el.getBoundingClientRect())
    .filter((b) => b.height > 0 && b.width > 0);
  const stageFoot = drawn.length ? Math.max(...drawn.map((b) => b.bottom)) : null;
  let band = 0;
  if (tray && dockTop !== null) {
    // Every visible thing in the stage between the board's foot and the dock fills its rows; the band is the largest
    // run of rows nothing covers.
    const spans = [...document.querySelectorAll<HTMLElement>("[data-game-stage] *")]
      .filter((el) => {
        const s = getComputedStyle(el);
        return (
          s.visibility !== "hidden" &&
          s.display !== "none" &&
          Number(s.opacity) > 0 &&
          !el.querySelector("[data-game-controls]")
        );
      })
      .map((el) => el.getBoundingClientRect())
      .filter((b) => b.height > 0 && b.width > 0 && b.bottom > tray.bottom && b.top < dockTop)
      .map((b) => [Math.max(b.top, tray.bottom), Math.min(b.bottom, dockTop)] as [number, number])
      .sort((a, b) => a[0] - b[0]);
    let at = tray.bottom;
    for (const [top, bottom] of spans) {
      if (top > at) band = Math.max(band, top - at);
      at = Math.max(at, bottom);
    }
    band = Math.max(band, dockTop - at);
  }
  return {
    region: region ? { top: region.top, bottom: region.bottom } : null,
    tray: tray ? { top: tray.top, bottom: tray.bottom } : null,
    dockTop,
    dockBottom,
    stageFoot,
    ...panelProbe(),
    band,
    inner: innerHeight,
  };
}

const failures: string[] = [];
const rows: string[] = [];
let proofs = 0;
const server = await startSafeAreaServer({
  cacheDir: "node_modules/.vite-phone-gap",
  buildId: "phone-gap-check",
});
fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  for (const game of games) {
    const pub = splitPuzzle(withSeededRandom(41, () => generatePuzzle(game as never))).pub;
    // One page a game, opened at the first size and resized through the rest (the layout is CSS and resize observers,
    // so a resize draws what a fresh open at that size does).
    const [w0, h0] = SIZES[0]!;
    const { context, page } = await openThemeScreen(
      browser,
      server.origin,
      {
        name: game,
        mode: "practice",
        search: { page: game },
        plain: true,
        go: async (p) => {
          await p.locator("[data-game-page-play]").first().click({ timeout: 30_000 });
          await p.locator("[data-game-stage]").waitFor({ timeout: 30_000 });
          await p
            .locator("[data-game-tray][data-placed]")
            .waitFor({ state: "attached", timeout: 30_000 });
          await p.waitForTimeout(1500);
        },
      },
      { name: `${w0}x${h0}`, w: w0, h: h0, scale: 1 },
      async (ctx) => {
        await ctx.addInitScript(
          ([g, p]) => {
            let held: { puzzles?: Record<string, unknown> } | undefined;
            Object.defineProperty(window, "__harness", {
              configurable: true,
              get: () => held,
              set: (v) => {
                held = v;
                if (held?.puzzles) held.puzzles[g as string] = p;
              },
            });
          },
          [game, pub] as const,
        );
      },
    );
    for (const [w, h] of SIZES) {
      const where = `${game} at ${w}×${h}`;
      try {
        if (w !== w0 || h !== h0) {
          await page.setViewportSize({ width: w, height: h });
          await page.waitForTimeout(800);
        }
        const s = await page.evaluate(probe);
        const noTray = NO_TRAY.includes(game);
        if (!s.region || (!noTray && (!s.tray || s.tray.bottom <= s.tray.top))) {
          failures.push(`${where}: no board placed`);
          continue;
        }
        if (s.tray && !noTray && (s.tray.top < s.region.top - 0.5 || s.tray.bottom > s.region.bottom + 0.5))
          failures.push(`${where}: the board runs out of the game region`);
        // Forage's signed look: the traced word stands on its plaque under the board, at its signed place.
        const plaque = game === "wordhunt" ? await page.evaluate(() => {
          const b = document.querySelector("[data-fg-entry] button.fg-plaque")?.getBoundingClientRect();
          const board = document.querySelector("[data-wordhunt-board]")?.getBoundingClientRect();
          return b && board ? { left: b.left, top: b.top, width: b.width, boardFoot: board.bottom } : null;
        }) : null;
        if (plaque) {
          const top = foragePlaqueTop(h);
          if (Math.abs(plaque.top - top) > SIGNED_PX || Math.abs(plaque.width - 252) > SIGNED_PX || Math.abs(plaque.left - (w - 252) / 2) > SIGNED_PX || plaque.boardFoot > plaque.top)
            failures.push(`${where}: the word plaque is at ${plaque.left.toFixed(1)}, ${plaque.top.toFixed(1)}, ${plaque.width.toFixed(0)} wide (signed ${((w - 252) / 2).toFixed(1)}, ${top.toFixed(1)}, 252 wide, under the board)`);
        }
        // Joe (14 Dec 2026): the board's group centred in its space (puzzle-frame-lib, the frame's own reading).
        const f = await page.evaluate(probeFrame);
        const signed = SIGNED_LAYOUT[game];
        if (signed || noTray) failures.push(...(await signedPlace(page, game, w, h, {})).map((p) => `${where}: ${p}`));
        // Forage always reserves a 32 px traced-word status row above its centred artwork.
        if (game === "wordhunt" && !signed) {
          const fg = await page.evaluate(() => {
            const arena = document.querySelector('[data-polish="wordhunt"][data-fg-row] [data-game-arena]');
            const chip = arena?.querySelector(':scope > [role="status"]')?.getBoundingClientRect();
            const area = arena?.querySelector(".word-confirmation-board-space")?.getBoundingClientRect();
            const art = arena?.querySelector("[data-wordhunt-board]")?.getBoundingClientRect();
            return chip && area && art ? { chip: chip.toJSON(), area: area.toJSON(), art: art.toJSON() } : null;
          });
          if (!fg || Math.abs(fg.chip.height - 32) > 0.5 || fg.chip.top < f.topLimit - 0.5 ||
              Math.abs(fg.chip.bottom - fg.area.top) > 0.5 || fg.area.bottom > f.bottomLimit + 0.5 ||
              fg.art.width <= 0 || fg.art.height <= 0 || fg.art.top < fg.area.top - 0.5 ||
              fg.art.bottom > fg.area.bottom + 0.5 || fg.art.left < fg.area.left - 0.5 || fg.art.right > fg.area.right + 0.5 ||
              Math.abs(fg.area.left + fg.area.right - fg.art.left - fg.art.right) > 1) {
            failures.push(`${where}: board outside its trace row and controls: ${JSON.stringify(fg)}`);
          } else {
            f.topLimit = fg.area.top;
            f.bottomLimit = fg.area.bottom;
            f.groupTop = fg.art.top;
            f.groupBottom = fg.art.bottom;
          }
        }
        const above = f.groupTop - f.topLimit;
        const below = f.bottomLimit - f.groupBottom;
        const fills = f.groupBottom - f.groupTop >= f.bottomLimit - f.topLimit - MAX_BAND;
        if (s.dockTop !== null && s.dockBottom !== null) {
          if (s.tray && s.tray.bottom > s.dockTop + 0.5)
            failures.push(`${where}: the board runs under the controls`);
          const foot = s.inner - s.dockBottom;
          // Forage's plaque has its own signed place, checked above.
          if (!plaque && foot > MAX_FOOT)
            failures.push(
              `${where}: the controls end ${foot.toFixed(0)} px above the bottom (at most ${MAX_FOOT}: thumb reach)`,
            );
          if (!signed && !noTray && !fills && Math.abs(above - below) > MAX_BAND)
            failures.push(`${where}: the board is not centred (${above.toFixed(0)} px above it, ${below.toFixed(0)} px below)`);
          rows.push(
            `${where}: above ${above.toFixed(0)}, below ${below.toFixed(0)}, foot ${foot.toFixed(0)}`,
          );
        } else {
          if (!signed && !noTray && !fills && Math.abs(above - below) > MAX_BAND)
            failures.push(`${where}: the board is not centred (${above.toFixed(0)} px above it, ${below.toFixed(0)} px below)`);
          rows.push(`${where}: above ${above.toFixed(0)}, below ${below.toFixed(0)}, no controls below`);
        }
        // The figure slot (the puzzle frame): covering nothing the stage draws, its figures exactly the board's own.
        if (s.panel && s.panelCovers.length) failures.push(`${where}: the figure slot covers ${s.panelCovers.slice(0, 3).join(", ")}`);
        if (f.stripCovers.length) failures.push(`${where}: the count strip covers ${f.stripCovers.slice(0, 3).join(", ")}`);
        // Independent starting counters for the seed-41 deals. Check units, denominators
        // and secondary counters too. An absent panel or an unknown own figure cannot pass.
        const initial: Record<string, string[]> = {
          wordhunt: ["0/70points", "Lit0/36", "Words0"],
          strikeout: ["0/5words", "12strikesleft"],
          wordslide: ["0moves", "par6", "Words0/5"],
          tilegrid: ["0/2crosses", "Placed0/15"],
        };
        const expected = initial[game];
        if (signed) {
          const shown = page.locator(".play-count:visible");
          const count = (await shown.count()) ? (await shown.first().innerText()).replace(/\s+/g, " ").trim() : null;
          if (count !== signed.count) failures.push(`${where}: the signed count reads ${JSON.stringify(count)}, not ${JSON.stringify(signed.count)}`);
          if (s.panel) failures.push(`${where}: the old figure slot shows beside the signed layout`);
        } else if (expected && f.strip) {
          // The shared count strip says the count in the signed look's own words: the same starting figures, the main one first.
          const figures = (words: string) => words.replace(/\s*\/\s*/g, "/").match(/\d+(?:\/\d+)?/g) ?? [];
          const want = expected.flatMap(figures);
          const seen = figures(f.stripText);
          if (s.panel || seen[0] !== want[0] || seen.some((n) => !want.includes(n)))
            failures.push(`${where}: expected the starting figures ${want.join(", ")} in the count strip, saw ${JSON.stringify(f.stripText)}`);
        } else if (expected) {
          const actual = await page.locator("[data-figure-own] :is(.figure-line, .figure-side-item)").evaluateAll(els =>
            els.map(el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ? el.textContent?.replace(/\s/g, "") : null));
          if (!s.panel || !s.panelOwn || s.panelFigures.join("|") !== "0" || JSON.stringify(actual) !== JSON.stringify(expected))
            failures.push(`${where}: expected ${JSON.stringify(expected)}, saw ${JSON.stringify(actual)}`);
        } else if (s.panelOwn) {
          if (!["tubes", "fillomino", "shikaku"].includes(game) || s.panelFigures.join("|") !== "0")
            failures.push(`${where}: unexpected own figure ${s.panelFigures.join("|")}`);
        }
        if (game === "target") {
          const counter = page.locator(".nex-par");
          const goal = page.locator(".exr-target-number");
          if (!(await counter.isVisible()) || !(await goal.isVisible()) ||
              (await counter.innerText()).replace(/\s/g, "") !== "Par4" || (await goal.innerText()).trim() !== "464")
            failures.push(`${where}: expected Par 4 and target 464`);
          // The moves are read out, not shown, and the plate stands at its signed place.
          const status = ((await page.locator("[data-exact-look] [role=status]").textContent()) ?? "").trim();
          if (status !== "Moves 0, par 4") failures.push(`${where}: expected "Moves 0, par 4" read out, not ${JSON.stringify(status)}`);
          const plate = await page.locator("[data-exact-look] .nex-plate").boundingBox();
          const off = plate ? [plate.x - 8, plate.width - (w - 16), ...(w === 390 && h === 844 ? [plate.y - 61, plate.height - 159] : [])] : [Infinity];
          if (off.some((d) => Math.abs(d) > SIGNED_PX)) failures.push(`${where}: the target plate is not at its signed place: ${JSON.stringify(plate)}`);
        }
        if (s.panel && !s.panelOwn && s.panelFigures.join("|") !== s.boardFigures.join("|")) failures.push(`${where}: the slot shows ${s.panelFigures.join(", ") || "nothing"}, the board ${s.boardFigures.join(", ") || "nothing"}`);
        if (s.panel) rows.push(`${where}: slot ${(s.panel.bottom - s.panel.top).toFixed(0)} px, ${s.panelFigures.length} figure(s)`);
        proofs++;
      } catch (e) {
        failures.push(`${where}: harness: ${String((e as Error).message ?? e).split("\n")[0]}`);
      }
    }
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}

if (process.argv.includes("--report")) for (const r of rows) console.log(`  ${r}`);
if (failures.length) {
  for (const f of failures) console.log(`  ${f}`);
  console.log(`FAIL: phone-gap-check: ${failures.length} problem(s)`);
  process.exit(1);
}
console.log(
  `PASS: phone-gap-check: ${games.length} games × ${SIZES.length} phone sizes (${proofs} draws): the controls within ${MAX_FOOT} px of the bottom, the board centred above them (the bands either side within ${MAX_BAND} px) or at its signed place, the figure slot covering nothing and showing the board's own figures.`,
);
process.exit(0);
