/**
 * reveal-beat-check (stage 4 PR 4.3): the reveal sequence's one timeline table (src/lib/results/timings.ts) and the
 * puzzle answer reveal's opening beat (src/lib/results/openingBeat.ts, OpeningBeat.tsx), approved by Joe on 1 Dec 2026.
 *
 * 1. The table, pure: the arcade charge's length and its 140 ms holds at each tier mark passed below the score, the
 *    tiers in order at their marks, the fill never going back and landing on the stored score; the puzzle row landing
 *    at 550 ms (70 ms holds) with the glide 750–1,050 ms; the tiers and the gate's every condition; the glide's
 *    geometry landing exactly on the dial's ring.
 * 2. In headless Chromium, on the room harness (scripts/theme-screens.ts) with the beat allowed
 *    (__DUELZ_ALLOW_REVEAL_BEAT__) and held at chosen times (__DUELZ_REVEAL_BEAT_AT__), Box Six at 375x667 and 390x844:
 *    the overlay is fixed and outside the layout (the answer stage's box while the arc charges is its settled box), the
 *    settled board is main's size (scripts/fixtures/answer-board-sizes-main.json, the board-size check's figures), the
 *    glide ends on the score band's arc (answer reveal redesign, 4 Dec 2026), a tap skips to the settled screen, and
 *    nothing starts (the band arc drawn at once in its final colour) under reduced motion, without
 *    the check's allowance (a browser under automation) or in a room reveal with no time left. Gemstone's arcade reveal
 *    follows the table: the number and the tier word at each held time are the table's.
 *
 *   bun scripts/reveal-beat-check.ts
 */
import { existsSync, readFileSync } from "node:fs";

import { BEAT, beatAllowed, beatGlide, type BeatConditions } from "../src/lib/results/openingBeat";
import { SEQUENCE, sequencePlan, tierAt, valueAt } from "../src/lib/results/timings";
import { REEL_STOPS, reelIndexFor } from "../src/lib/results/reel";
import { TIERS, topTier } from "../src/lib/results/tiers";
import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room, type ThemeScreen } from "./theme-screens";

let passes = 0;
const failures: string[] = [];
const check = (ok: boolean, message: string) => (ok ? passes++ : failures.push(message));
const near = (a: number, b: number, eps: number) => Math.abs(a - b) <= eps;

// ------------------------------------------------------------------ 1. the table, pure
{
  for (const surface of ["arcade", "puzzle"] as const) {
    for (let s = 0; s <= 200; s++) {
      const p = sequencePlan(s, surface);
      let prev = -1;
      let prevT = -Infinity;
      let ok = true;
      for (const [t, v] of p.points) {
        if (v < prev - 1e-9 || t < prevT - 1e-9) ok = false;
        prev = v;
        prevT = t;
      }
      check(ok, `${surface} ${s}: the fill and the clock never go back`);
      check(valueAt(p, p.land) === s && valueAt(p, p.land + 5000) === s, `${surface} ${s}: the fill lands on the stored score`);
      check(valueAt(p, 0) === 0, `${surface} ${s}: the fill starts at 0`);
      const want = TIERS.filter((t) => t.at <= s).map((t) => t.word).join();
      check(p.tiers.map((x) => x.tier.word).join() === want, `${surface} ${s}: the tiers arrive in order (${p.tiers.map((x) => x.tier.word).join()} for ${want})`);
      for (const x of p.tiers) {
        check(valueAt(p, x.at) === x.tier.at, `${surface} ${s}: ${x.tier.word} arrives as the fill reaches ${x.tier.at}`);
        check(x.holds === x.tier.at < s, `${surface} ${s}: ${x.tier.word} holds only below the score`);
        if (x.holds) check(valueAt(p, x.at + SEQUENCE[surface].holdMs - 1) === x.tier.at, `${surface} ${s}: the arc holds at ${x.tier.at}`);
      }
      check((p.top?.tier.word ?? null) === (topTier(s)?.word ?? null), `${surface} ${s}: the top tier is the score's`);
      check(tierAt(p, p.land)?.tier.word === topTier(s)?.word || (!topTier(s) && !tierAt(p, p.land)), `${surface} ${s}: by the landing the top tier has arrived`);
      if (surface === "arcade") {
        const holds = TIERS.filter((t) => t.at < s).length;
        const charge = Math.min(1400, 600 + 4 * s);
        check(near(p.land, 200 + charge + holds * 140, 0.5), `arcade ${s}: lands at 200 + charge ${charge} + ${holds} holds (${p.land})`);
        check(p.end <= 5000 - 1000, `arcade ${s}: ends by 4 s, inside a room's 5 s reveal with a second to spare (${p.end})`);
      } else {
        check(near(p.land, BEAT.chargeMs, 0.5), `puzzle ${s}: lands at ${BEAT.chargeMs} ms with its holds (${p.land})`);
        check(p.glideFrom === 750 && p.end === 1050, `puzzle ${s}: the glide 750–1,050 ms`);
      }
    }
  }
  check(topTier(149) === null && topTier(150)?.word === "Charged" && topTier(175)?.word === "Supercharged" && topTier(190)?.word === "Overload" && topTier(200)?.word === "Lightning" && topTier(null) === null, "the tiers: Charged 150, Supercharged 175, Overload 190, Lightning 200");
  check(TIERS.filter((t) => t.crackle).map((t) => t.word).join() === "Lightning", "only Lightning crackles");
  const base: BeatConditions = { celebrate: true, fresh: true, reducedMotion: false, batterySaver: false, automated: false, score: 176 };
  check(beatAllowed(base), "the beat plays on a fresh reveal with celebrations on");
  for (const [k, v] of [["celebrate", false], ["fresh", false], ["reducedMotion", true], ["batterySaver", true], ["automated", true], ["score", null]] as const) {
    check(!beatAllowed({ ...base, [k]: v }), `never with ${k} = ${String(v)}`);
  }
  const from = { cx: 200, cy: 400, r: 98 };
  const to = { cx: 340, cy: 150, r: 22 };
  const end = beatGlide(from, to, 1);
  check(near(from.cx + end.dx, to.cx, 1e-9) && near(from.cy + end.dy, to.cy, 1e-9) && near(from.r * end.scale, to.r, 1e-9), "the glide's last frame puts the full ring exactly on the dial's");
  const start = beatGlide(from, to, 0);
  check(start.dx === 0 && start.dy === 0 && start.scale === 1, "the glide starts from the full ring");
}

// ------------------------------------------------------------------ 2. in the browser
const CHROMIUM = CHROMIUM_PATHS.find((path): path is string => Boolean(path && existsSync(path)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const MAIN = JSON.parse(readFileSync("scripts/fixtures/answer-board-sizes-main.json", "utf8")) as Record<string, { w: number; h: number; rMin: number | null }>;
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-reveal-beat", buildId: "reveal-beat-check" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
type Page = import("playwright").Page;

/** A room reveal whose phase starts `aheadMs` from now (a cold page takes seconds to draw; negative: long past). */
const puzzleRoom = (aheadMs: number, globals: Record<string, unknown>): ThemeScreen => ({
  name: "reveal beat",
  mode: "room",
  room: () => {
    const r = room("in_progress", "reveal", { puzzleType: "sudoku", answer: "" })();
    r.duel.phase_started_at = new Date(Date.now() + aheadMs).toISOString();
    return r;
  },
  waitMs: 0,
  plain: true,
  globals,
});
const hold = (page: Page, at: number) => page.evaluate((v) => ((window as unknown as Record<string, number>).__DUELZ_REVEAL_BEAT_AT__ = v), at);
const frames = (page: Page) => page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
const stageBox = (page: Page) =>
  page.evaluate(() => {
    const el = document.querySelector<HTMLElement>(".answer-reveal-content");
    if (!el) return null;
    // The layout box, the rise's transform taken off (offset sizes and the parent's rect).
    const r = el.getBoundingClientRect();
    return { top: Math.round(el.offsetTop), left: Math.round(el.offsetLeft), w: Math.round(el.offsetWidth), h: Math.round(el.offsetHeight), screenTop: Math.round(r.top) };
  });
/** The largest answer board's drawn box and the cells' smallest radius (answer-board-size-check's way). */
const board = (page: Page) =>
  page.evaluate(() => {
    const card = document.querySelector<HTMLElement>(".answer-reveal-content");
    if (!card) return null;
    const shown = (el: Element) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return cs.display !== "none" && cs.visibility !== "hidden" && r.width > 0 && r.height > 0;
    };
    const boards: DOMRect[] = [];
    const walk = (el: Element) => {
      for (const child of Array.from(el.children)) {
        if (!shown(child)) continue;
        const r = child.getBoundingClientRect();
        const cs = getComputedStyle(child);
        const big = r.width >= 56 && r.height >= 56;
        if (child.hasAttribute("data-reveal-board") || (/^(CANVAS|svg|IMG)$/i.test(child.tagName) && r.height >= 56) || (big && (cs.display === "grid" || cs.display === "inline-grid"))) boards.push(r);
        else walk(child);
      }
    };
    walk(card);
    const largest = boards.reduce<DOMRect | null>((a, b) => (!a || b.width * b.height > a.width * a.height ? b : a), null);
    const radii = Array.from(card.querySelectorAll<HTMLElement>("[style*='--puzzle-cell-radius']")).map((el) => parseFloat(el.style.getPropertyValue("--puzzle-cell-radius")));
    return { w: largest?.width ?? 0, h: largest?.height ?? 0, rMin: radii.length ? Math.min(...radii) : null };
  });
const ringBox = (page: Page, selector: string) =>
  page.evaluate((sel) => {
    // The fill ring: the arc's second circle, measured as drawn (its whole circle's box, transform included).
    const circle = document.querySelectorAll<SVGCircleElement>(`${sel} .arc-meter-svg circle`)[1];
    if (!circle) return null;
    const r = circle.getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width };
  }, selector);

try {
  for (const [w, h] of [[375, 667], [390, 844]] as const) {
    const vp = { name: `${w}x${h}`, w, h };
    const where = `Box Six ${vp.name}`;
    // Held: the charge, the glide's end, the settled screen.
    {
      const { context, page } = await openThemeScreen(browser, server.origin, puzzleRoom(60_000, { __DUELZ_ALLOW_REVEAL_BEAT__: true, __DUELZ_REVEAL_BEAT_AT__: 300 }), vp);
      try {
        await page.waitForSelector("[data-opening-beat]", { state: "attached", timeout: 60_000 });
        await frames(page);
        const overlay = await page.evaluate(() => {
          const el = document.querySelector<HTMLElement>("[data-opening-beat]");
          return el ? { position: getComputedStyle(el).position, inReveal: !!el.closest("[data-answer-reveal]"), beat: document.querySelector("[data-answer-reveal]")?.getAttribute("data-beat") } : null;
        });
        check(overlay?.position === "fixed" && overlay.inReveal === false, `${where}: the beat is a fixed overlay outside the reveal (${JSON.stringify(overlay)})`);
        check(overlay?.beat === "run", `${where}: the reveal is marked running while the arc charges (${overlay?.beat})`);
        const during = await stageBox(page);
        const dialHidden = await page.evaluate(() => {
          const d = document.querySelector<HTMLElement>("[data-reveal-band] .arc-meter[data-band]");
          return d ? getComputedStyle(d).visibility : null;
        });
        check(dialHidden === "hidden", `${where}: the dial's place is kept, hidden, while the arc charges (${dialHidden})`);
        // The glide's last frame: the overlay's ring on the dial's.
        await hold(page, BEAT.endMs - 1);
        await frames(page);
        await page.waitForTimeout(80);
        const arc = await ringBox(page, "[data-beat-arc]");
        const dial = await ringBox(page, "[data-reveal-band] .arc-meter[data-band]");
        check(!!arc && !!dial && near(arc.cx, dial.cx, 1.5) && near(arc.cy, dial.cy, 1.5) && near(arc.w, dial.w, 1.5), `${where}: the glide ends on the dial's ring (arc ${JSON.stringify(arc)}, dial ${JSON.stringify(dial)})`);
        // Settled.
        await hold(page, 9000);
        await page.waitForSelector("[data-opening-beat]", { state: "detached", timeout: 5000 });
        await page.waitForTimeout(400);
        const after = await stageBox(page);
        check(!!during && !!after && during.top === after.top && during.left === after.left && during.w === after.w && during.h === after.h, `${where}: the answer stage's layout box is the same while the arc charges as settled (${JSON.stringify(during)} → ${JSON.stringify(after)})`);
        const b = await board(page);
        const was = MAIN[`sudoku ${vp.name}`];
        check(!!b && !!was && b.w >= was.w - 0.5 && b.h >= was.h - 0.5 && (was.rMin === null || (b.rMin !== null && b.rMin >= was.rMin - 0.05)), `${where}: the settled board is main's size (${JSON.stringify(b)}, main ${JSON.stringify(was)})`);
        const settled = await page.evaluate(() => ({ beat: document.querySelector("[data-answer-reveal]")?.getAttribute("data-beat") ?? null, dial: getComputedStyle(document.querySelector("[data-reveal-band] .arc-meter[data-band]")!).visibility }));
        check(settled.beat === null && settled.dial === "visible", `${where}: settled, the reveal is unmarked and the dial shows (${JSON.stringify(settled)})`);
      } finally {
        await context.close();
      }
    }
    // A tap skips: real time, tap at once.
    {
      const { context, page } = await openThemeScreen(browser, server.origin, puzzleRoom(60_000, { __DUELZ_ALLOW_REVEAL_BEAT__: true, __DUELZ_REVEAL_BEAT_AT__: 200 }), vp);
      try {
        await page.waitForSelector("[data-opening-beat]", { state: "attached", timeout: 60_000 });
        await page.mouse.click(w / 2, h / 2);
        await page.waitForSelector("[data-opening-beat]", { state: "detached", timeout: 1000 }).catch(() => undefined);
        const gone = await page.evaluate(() => !document.querySelector("[data-opening-beat]"));
        check(gone, `${where}: a tap skips to the settled screen`);
      } finally {
        await context.close();
      }
    }
  }
  // Never started: reduced motion, automation without the allowance, a room with no time left.
  for (const [what, screen, reduced] of [
    ["reduced motion", puzzleRoom(60_000, { __DUELZ_ALLOW_REVEAL_BEAT__: true }), true],
    ["a browser under automation", puzzleRoom(60_000, {}), false],
    ["a room reveal with no time left", puzzleRoom(-60_000, { __DUELZ_ALLOW_REVEAL_BEAT__: true }), false],
  ] as const) {
    const { context, page } = await openThemeScreen(browser, server.origin, screen, { name: "390x844", w: 390, h: 844 });
    try {
      if (reduced) {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.reload();
      }
      await page.waitForSelector("[data-reveal-band]", { timeout: 60_000 });
      await page.waitForTimeout(1500);
      const saw = await page.evaluate(() => !!document.querySelector("[data-opening-beat]") || !!document.querySelector("[data-answer-reveal][data-beat]"));
      check(!saw, `never with ${what}`);
      // No charge, so the band arc is drawn at once in its final colour (the harness's stored 176: gold, a star).
      const arc = await page.evaluate(() => {
        const el = document.querySelector<HTMLElement>("[data-reveal-band] .arc-meter[data-band]");
        return el ? { step: el.getAttribute("data-arc-step"), colour: el.style.getPropertyValue("--arc-colour") } : null;
      });
      check(arc?.step === "5" && arc.colour === "var(--jz-arc-5)", `with ${what} the band arc is drawn in its final colour (${JSON.stringify(arc)})`);
    } finally {
      await context.close();
    }
  }
  // Gemstone's arcade reveal follows the table.
  {
    const SCORE = 194;
    const plan = sequencePlan(SCORE, "arcade");
    const arcadeRoom: ThemeScreen = {
      name: "arcade sequence",
      mode: "room",
      room: () => {
        const r = room("in_progress", "reveal", { arcade: true, players: 6, answer: "", scores: (slot) => (slot === 1 ? SCORE : 190 - slot * 13) })();
        r.duel.phase_started_at = new Date(Date.now() + 60_000).toISOString();
        return r;
      },
      waitMs: 0,
      plain: true,
      globals: { __DUELZ_ALLOW_REVEAL_BEAT__: true, __DUELZ_REVEAL_BEAT_AT__: 0 },
    };
    const { context, page } = await openThemeScreen(browser, server.origin, arcadeRoom, { name: "390x844", w: 390, h: 844 });
    try {
      await page.waitForSelector("[data-reveal-tier]", { state: "attached", timeout: 60_000 });
      for (const at of [300, Math.round(plan.tiers[0]!.at) + 20, Math.round(plan.tiers[1]!.at) + 20, Math.round(plan.land) + 20]) {
        await hold(page, at);
        await frames(page);
        await page.waitForTimeout(60);
        const seen = await page.evaluate(() => ({
          number: Number(document.querySelector("[data-reveal-score]")?.textContent?.trim()),
          // Changed with Joe's request, 5 Dec 2026 (#626, the tier word's reel): the word on show is the reel's own.
          word: document.querySelector("[data-reveal-tier]")?.getAttribute("data-reel-word") ?? null,
        }));
        const want = { number: valueAt(plan, at), word: REEL_STOPS[reelIndexFor(valueAt(plan, at))]!.word };
        check(near(seen.number, want.number, 1), `Gemstone at ${at} ms: the number is the table's (${seen.number}, want ${want.number})`);
        check(seen.word === want.word && (at < plan.tiers[0]!.at || seen.word === tierAt(plan, at)?.tier.word), `Gemstone at ${at} ms: the tier word is the table's (${seen.word}, want ${want.word})`);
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
  for (const f of failures.slice(0, 40)) console.log(`FAIL ${f}`);
  console.log(`FAIL reveal-beat-check: ${failures.length} of ${passes + failures.length} checks failed`);
  process.exit(1);
}
console.log(`PASS reveal-beat-check: ${passes} checks — the reveal sequence's table, the puzzle beat's overlay, glide, skip and gates, and the arcade sequence`);
