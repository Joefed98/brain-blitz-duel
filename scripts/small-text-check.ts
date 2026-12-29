/**
 * small-text-check (look fix G18, Dec 2026; games audit G18): no visible text on the screens the audit named is under
 * 11 px: Lookout's and Lamplighter's intro pictures (the letters, "Before" and "After"), the "Demo" label, Polypotions'
 * reveal line and Matchmaker's "Memory mistakes" ("Best streak" before pairRev 6). Draws each screen at 375x667 and 390x844 and reads every drawn text
 * node's computed size (`sr-only` text, dev lines, a player's badge initial and Matchmaker's gold-card star, which is the board's art, left out). Pass `--scan` to
 * print every smaller text on the screen instead of judging. Canvas art (a demo's own picture) is not text nodes.
 *
 *   bun scripts/small-text-check.ts [--scan] [--shots=<dir>]
 */
import { existsSync, mkdirSync } from "node:fs";

import { startSafeAreaServer } from "./safe-area-server";
import { DEVICE_INIT } from "./device-emulation";
import { ONBOARDING_KEY } from "../src/lib/onboarding";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { bankedIntroExample } from "../src/lib/duel/puzzleBank.server";
import { bundledIntroDemo } from "../src/lib/duel/bundledDemos";
import { INTRO_EXAMPLE_SEED } from "../src/lib/duel/puzzleDemo";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room, type ThemeScreen, type ThemeViewport } from "./theme-screens";

const scan = process.argv.includes("--scan");
const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (shots) mkdirSync(shots, { recursive: true });
const SIZES: ThemeViewport[] = [
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];
const MIN_PX = 11;

interface Draw {
  name: string;
  screen?: (type: string) => ThemeScreen;
  expectedText?: string;
  shotName?: string;
  /** A practice round's intro on the game's own example deal (the bundled demo playing where it has one). */
  intro?: boolean;
  type: string;
}
const pub = (p: PuzzleData) => splitPuzzle(p).pub as PuzzleData;
const revealOf = (type: string, score: number): ThemeScreen => ({
  name: `${type} reveal`,
  mode: "room",
  room: room("in_progress", "reveal", { puzzleType: type, answer: "", scores: (slot: number) => (slot === 1 ? score : 120 - slot) }),
  waitMs: 1200,
  plain: true,
});
const potionsPartialReveal = (): ThemeScreen => {
  const screen = revealOf("tubes", 13);
  return {
    ...screen,
    room: () => {
      const fixture = screen.room!();
      const player = fixture.results.find((row) => row.player_slot === 1)!;
      Object.assign(player, { is_correct: false, extra: { progress: 10, parts: { kind: "partial", base: 13 } } });
      return fixture;
    },
  };
};
const DRAWS: Draw[] = [
  { name: "Lookout intro", type: "wordsearch", intro: true },
  { name: "Lamplighter intro", type: "lightup", intro: true },
  { name: "Tessellate intro (a demo)", type: "blockparty", intro: true },
  { name: "Polypotions reveal (unfinished)", type: "tubes", screen: (t) => revealOf(t, 13) },
  {
    name: "Polypotions reveal (partial progress)",
    type: "tubes",
    screen: potionsPartialReveal,
    expectedText: "13 for progress · 10 % of the way",
    shotName: "tubes-partial-reveal",
  },
  // Changed 24 Dec 2026 (Joe's standing rule): the agreed Matchmaker (pairRev 6) counts mismatches and memory mistakes, not a streak; before: expectedText "Best streak".
  { name: "Matchmaker reveal", type: "pairmatch", screen: (t) => revealOf(t, 92), expectedText: "Memory mistakes" },
  { name: "Lookout reveal", type: "wordsearch", screen: (t) => revealOf(t, 92) },
];

const CHROMIUM = CHROMIUM_PATHS.find((path): path is string => Boolean(path && existsSync(path)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-board-size", buildId: "small-text-check" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
const failures: string[] = [];
let texts = 0;

async function openIntro(type: PuzzleType, viewport: ThemeViewport) {
  const context = await browser.newContext({ viewport: { width: viewport.w, height: viewport.h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await context.addInitScript(DEVICE_INIT);
  const example = bankedIntroExample(type) ?? withSeededRandom(INTRO_EXAMPLE_SEED, () => generatePuzzle(type));
  const bundled = bundledIntroDemo(type);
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
        demos: bundled ? { [type]: bundled } : {},
        demoDelayMs: 200,
        example: pub(example),
      },
    },
  );
  const page = await context.newPage();
  await page.goto(`${server.origin}/safe-area.html?mode=practice`, { timeout: 180_000 });
  await page.locator(".round-intro").waitFor({ timeout: 120_000 });
  return { context, page };
}
try {
  for (const viewport of SIZES)
    for (const draw of DRAWS) {
      const key = `${draw.name} ${viewport.name}`;
      try {
        const { context, page } = draw.intro ? await openIntro(draw.type as PuzzleType, viewport) : await openThemeScreen(browser, server.origin, draw.screen!(draw.type), viewport);
        try {
          await page.waitForTimeout(draw.name.includes("intro") ? 1500 : 800);
          if (draw.expectedText) await page.getByText(draw.expectedText, { exact: true }).waitFor();
          if (shots) {
            const shotName = draw.shotName ?? `${draw.type}-${draw.name.includes("intro") ? "intro" : "reveal"}`;
            await page.screenshot({ path: `${shots}/${shotName}-${viewport.name}.png` });
          }
          const found = await page.evaluate((min) => {
            const out: { text: string; px: number }[] = [];
            let count = 0;
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            for (let n = walker.nextNode(); n; n = walker.nextNode()) {
              const text = (n.textContent ?? "").trim();
              const el = n.parentElement;
              if (!text || !el) continue;
              // Left out: a player's badge initial (a disc), Matchmaker's gold-card star (the board's own art) and dev lines.
              if (el.closest("script,style,.sr-only,[data-dev],[data-player-badge],.pairmatch-gold-tag")) continue;
              const cs = getComputedStyle(el);
              const r = el.getBoundingClientRect();
              if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0 || r.width < 1 || r.height < 1) continue;
              if (r.bottom < 0 || r.top > window.innerHeight) continue;
              count++;
              const px = parseFloat(cs.fontSize);
              if (px < min - 0.01) out.push({ text: text.slice(0, 40), px });
            }
            return { count, out };
          }, MIN_PX);
          texts += found.count;
          for (const f of found.out) {
            if (scan) console.log(`${key}: "${f.text}" ${f.px}px`);
            else failures.push(`${key}: "${f.text}" is ${f.px} px, under ${MIN_PX}`);
          }
        } finally {
          await context.close();
        }
      } catch (e) {
        failures.push(`${key}: ${(e as Error).message.split("\n")[0]}`);
      }
    }
} finally {
  await browser.close();
  await server.close();
}
if (scan) process.exit(0);
if (failures.length) {
  console.log(`FAIL small-text-check: ${failures.length} problem(s) in ${texts} texts`);
  for (const f of failures) console.log("  - " + f);
  process.exit(1);
}
console.log(`PASS small-text-check: ${texts} texts on ${DRAWS.length} screens at ${SIZES.length} sizes, none under ${MIN_PX} px`);
