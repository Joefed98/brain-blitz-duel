/**
 * intro-category-line-check (look fix G2, Dec 2026; games audit G2, journeys B15): the round intro's category line
 * ("Arcade, Practice" / "Attention, Round 2 of 6", beside the level badge) is never cut with "…": it shrinks to fit
 * (never under 10 px) and takes two lines only past that. Practice's round intro (the longest line: "…, Practice" beside
 * the level badge, the back arrow and the best with its stars), at 360x640, 375x667 and 390x844: the line's text lies
 * inside its box and the screen, its size is 10 px or more, nothing is drawn with an ellipsis, and the name above it is
 * untouched (still on its row, not overlapped by the line). Also at 320x568, the narrowest phone: Joe's rule is that no
 * word is ever broken or cut (11 Dec 2026): the line, the game's name and the level badge's word are each measured letter
 * by letter, and a word whose letters sit on more than one line (a mid-word break: "Practi / ce") fails; the line shrinks
 * to 10 px, then breaks only between words.
 *
 *   bun scripts/intro-category-line-check.ts [--shots=<dir>] [--verbose]
 */
import { existsSync, mkdirSync } from "node:fs";

import { startSafeAreaServer } from "./safe-area-server";
import { DEVICE_INIT } from "./device-emulation";
import { ONBOARDING_KEY } from "../src/lib/onboarding";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { bankedIntroExample } from "../src/lib/duel/puzzleBank.server";
import { INTRO_EXAMPLE_SEED } from "../src/lib/duel/puzzleDemo";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { CHROMIUM_PATHS, fixThemeClock, type ThemeViewport } from "./theme-screens";

const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (shots) mkdirSync(shots, { recursive: true });
// Practice intros of four games drawn on the harness (their own deals): the category line and the level badge are measured.
// Attention, Number and Pattern games are at 375 (a longer category name, one more word).
const SIZES: ThemeViewport[] = [
  { name: "320x568", w: 320, h: 568 },
  { name: "360x640", w: 360, h: 640 },
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];
// Box Six is the short name; the others have names that take two lines on the narrowest half (Don’t Break the Chain, Integer
// Pyramid) and the arcade's longest category line.
const CASES = [{ type: "sudoku" }, { type: "chain" }, { type: "numpyramid" }, { type: "bastion" }];
/** null: the line as dealt. */
const VARIANTS: (string | null)[] = [null, "Attention, Practice", "Attention, Round 2 of 6"];

/** The words of the elements below drawn on more than one line, found letter by letter (a Range per character). */
const BROKEN_WORDS = (selectors: string[]) =>
  selectors.flatMap((sel) =>
    [...document.querySelectorAll<HTMLElement>(sel)].flatMap((el) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const letters: { ch: string; top: number; bottom: number }[] = [];
      for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
        const text = node.data;
        for (let i = 0; i < text.length; i++) {
          const range = document.createRange();
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const r = range.getClientRects()[0];
          letters.push({ ch: text[i]!, top: r ? r.top : Number.NaN, bottom: r ? r.bottom : Number.NaN });
        }
      }
      const broken: string[] = [];
      let word: typeof letters = [];
      const end = () => {
        const placed = word.filter((l) => !Number.isNaN(l.top));
        // Two letters of one word on different lines: one's top is at or below the other's bottom.
        if (placed.length > 1 && placed.some((l) => l.top >= placed[0]!.bottom - 1)) broken.push(word.map((l) => l.ch).join(""));
        word = [];
      };
      for (const l of letters) {
        if (/\s/.test(l.ch)) end();
        else word.push(l);
      }
      end();
      return broken.map((w) => `${sel}: "${w}"`);
    }),
  );

const pub = (p: PuzzleData) => splitPuzzle(p).pub as PuzzleData;
const CHROMIUM = CHROMIUM_PATHS.find((path): path is string => Boolean(path && existsSync(path)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-board-size", buildId: "intro-category-line-check" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
const failures: string[] = [];
let drawn = 0;
try {
  for (const viewport of SIZES)
    for (const c of CASES) {
      const key = `${c.type} ${viewport.name}`;
      // Practice's intro is the long one: the back arrow, "Logic, Practice", the level badge and the best with its stars.
      const context = await browser.newContext({ viewport: { width: viewport.w, height: viewport.h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
      await context.addInitScript(DEVICE_INIT);
      const type = c.type as PuzzleType;
      const example = bankedIntroExample(type) ?? withSeededRandom(INTRO_EXAMPLE_SEED, () => generatePuzzle(type));
      await context.addInitScript(
        (r) => {
          (window as unknown as { __harness: unknown }).__harness = r.harness;
          localStorage.setItem(r.key, "1");
        },
        {
          key: ONBOARDING_KEY,
          harness: {
            puzzles: { [type]: pub(withSeededRandom(41, () => generatePuzzle(type))) },
            verdict: { isCorrect: true, score: 150 },
            latencyMs: 50,
            submissions: [],
            verdictAt: null,
            room: null,
            search: { game: type },
            demos: {},
            demoDelayMs: 200,
            example: pub(example),
          },
        },
      );
      const page = await context.newPage();
      await page.goto(`${server.origin}/safe-area.html?mode=practice`, { timeout: 180_000 });
      await page.locator(".round-intro").waitFor({ timeout: 120_000 });
      await page.waitForTimeout(800);
      try {
        const found = await page.waitForSelector(".round-intro .game-frame-context-text", { timeout: 15_000 }).then(() => true, () => false);
        if (!found) {
          failures.push(`${key}: no intro drawn`);
          continue;
        }
        // The harness deals one game (Box Six, "Logic, Practice"); the widest real lines are drawn by swapping the text in the
        // header (the line refits as its width changes): "Attention," is the longest category word, "Round 2 of 6" the
        // longest room line.
        for (const variant of VARIANTS) {
          if (variant) {
            await page.evaluate((text) => {
              document.querySelector(".round-intro .game-frame-context-text")!.textContent = text;
            }, variant);
            await page.setViewportSize({ width: viewport.w + 1, height: viewport.h });
            await page.setViewportSize({ width: viewport.w, height: viewport.h });
            await page.waitForTimeout(400);
          }
          const label = variant ? `${key} "${variant}"` : key;
          const m = await page.evaluate((brokenSource) => {
            const brokenWords = new Function(`return (${brokenSource})`)() as (selectors: string[]) => string[];
            const el = document.querySelector<HTMLElement>(".round-intro .game-frame-context-text")!;
            const name = document.querySelector<HTMLElement>(".round-intro .game-frame-name, .round-intro .round-intro-title")!;
            const cs = getComputedStyle(el);
            const range = document.createRange();
            range.selectNodeContents(el);
            const tr = range.getBoundingClientRect();
            const er = el.getBoundingClientRect();
            const nr = name?.getBoundingClientRect();
            const left = document.querySelector(".round-intro .game-frame-left")!.getBoundingClientRect();
            const right = document.querySelector(".round-intro .intro-header-right")?.getBoundingClientRect();
            const mark = document.querySelector(".round-intro .intro-level-mark")?.getBoundingClientRect();
            return {
              text: el.textContent ?? "",
              size: parseFloat(cs.fontSize),
              scrollW: el.scrollWidth,
              clientW: el.clientWidth,
              ellipsis: cs.textOverflow === "ellipsis" && cs.overflow !== "visible",
              tl: tr.left,
              tr: tr.right,
              tb: tr.bottom,
              boxR: er.right,
              w: window.innerWidth,
              nameBottom: nr ? nr.bottom : 0,
              lineTop: tr.top,
              broken: brokenWords([".round-intro .game-frame-context-text", ".round-intro .round-intro-title", ".round-intro .intro-level-mark"]),
              // The level badge stays inside its half, clear of the line (beside it or under it) and of the right-hand group.
              // Nothing cut by the half that holds it: a name squeezed shorter than its own text (the half was a fixed 44 px, so
              // the name shrank to 9 px and showed its lower half) or drawn outside it.
              nameClipped: !!name && (name.scrollHeight > name.clientHeight + 1 || (!!nr && (nr.top < left.top - 1 || nr.bottom > left.bottom + 1))),
              markClipped: !!mark && (mark.bottom > left.bottom + 1 || mark.top < left.top - 1),
              markOutside: !!mark && mark.right > left.right + 1,
              markOnLine: !!mark && mark.left < tr.right - 1 && mark.right > tr.left + 1 && mark.top < tr.bottom - 1 && mark.bottom > tr.top + 1,
              leftOverRight: !!right && left.right > right.left + 1,
              headerBottom: document.querySelector(".round-intro [data-intro-header]")!.getBoundingClientRect().bottom,
              markBottom: mark ? mark.bottom : 0,
            };
          }, BROKEN_WORDS.toString());
          if (process.argv.includes("--verbose")) console.log(label, m.size, m.broken, `mark bottom ${m.markBottom}, header bottom ${m.headerBottom}`);
          drawn++;
          if (m.ellipsis && m.scrollW > m.clientW + 0.5) failures.push(`${label}: the category line is cut with an ellipsis: "${m.text}"`);
          if (m.scrollW > m.clientW + 1) failures.push(`${label}: the category line is wider than its box (${m.scrollW} against ${m.clientW}): "${m.text}"`);
          if (m.tr > m.w + 0.5 || m.tl < -0.5) failures.push(`${label}: the category line runs past the screen's edge`);
          for (const w of m.broken) failures.push(`${label}: a word is broken across lines, ${w}`);
          if (m.size < 10) failures.push(`${label}: the category line is ${m.size}px, under 10 px`);
          if (m.lineTop < m.nameBottom - 1) failures.push(`${label}: the category line is drawn over the game's name`);
          if (m.nameClipped) failures.push(`${label}: the game's name sticks out of its half of the header (clipped)`);
          if (m.markClipped) failures.push(`${label}: the level badge sticks out of its half of the header (clipped)`);
          if (m.markOutside) failures.push(`${label}: the level badge is drawn past its half of the header`);
          if (m.markOnLine) failures.push(`${label}: the level badge is drawn over the category line`);
          if (m.leftOverRight) failures.push(`${label}: the name's half runs into the best and the menu`);
          if (m.markBottom > m.headerBottom + 1) failures.push(`${label}: the level badge is drawn below the header (${m.markBottom})`);
          if (shots) await page.screenshot({ path: `${shots}/intro-${c.type}-${viewport.name}${variant ? "-" + variant.replace(/\W+/g, "-").toLowerCase() : ""}.png`, clip: { x: 0, y: 0, width: viewport.w, height: 90 } });
        }
      } finally {
        await context.close();
      }
    }
} finally {
  await browser.close();
  await server.close();
}
if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`FAIL intro-category-line-check: ${failures.length} problem(s) in ${drawn} intros`);
  process.exit(1);
}
console.log(`PASS intro-category-line-check: ${drawn} round intros (${CASES.map((c) => c.type).join(", ")} at 320x568, 360x640, 375x667 and 390x844), the category line whole, no word broken, never "…" (as dealt, with "Attention, Practice" and with "Attention, Round 2 of 6")`);
