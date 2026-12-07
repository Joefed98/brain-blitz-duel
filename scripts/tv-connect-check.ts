/**
 * The room TV that can't connect (8 Dec 2026, src/routes/tv.tsx, src/lib/tv/tvSession.ts): headless Chromium on the
 * safe-area harness's /tv route at 1280×720 and 1920×1080, every TV request failing as a dropped one does
 * (`window.__harnessTvFail`, scripts/safe-area-harness.tsx). The entry screen must not hang silent: after the first poll
 * there is no line, after TV_FAILS_BEFORE_LINE failed polls the plain line shows (inside the screen, big enough to read
 * from a sofa at 1920×1080, nothing scrolling), the TV keeps polling behind it, and when requests start answering the
 * line goes and the room shows.
 *
 *   bun scripts/tv-connect-check.ts [--shots=<dir>]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

import { TV_CONNECT_LINE, TV_FAILS_BEFORE_LINE, TV_POLL_MS } from "../src/lib/tv/tv";
import { buildTvView } from "../src/lib/tv/tv.server";
import { chromiumPath, puzzleFor } from "./arcade-viewport-lib";
import { DEVICE_INIT } from "./device-emulation";
import { startSafeAreaServer } from "./safe-area-server";

const SHOTS = process.argv.find((a) => a.startsWith("--shots="))?.slice(8) ?? null;
const SIZES = [[1280, 720], [1920, 1080]] as const;
let failed = 0;
const check = (ok: boolean, name: string) => {
  if (!ok) failed++;
  console.log(`${ok ? "  ok  " : "  FAIL"} ${name}`);
};

const NOW = Date.UTC(2026, 11, 8, 19, 0, 0);
const iso = (ms: number) => new Date(ms).toISOString();
const ROOM = "d0000000-0000-4000-8000-000000000001";
const players = ["Me", "Ali"].map((name, i) => ({
  id: `p${i + 1}`, duel_id: ROOM, player_slot: i + 1, display_name: name, user_id: `u${i + 1}`, public_id: `x${i + 1}`, ready_round: 0,
  intro_ready_round: 0, muted_by_host: false, last_reaction_at: null, last_seen_at: iso(NOW), status: "active", joined_at: iso(NOW - 60_000),
  colour: i * 3, icon: null, submitted_round: 0,
}));
const duel = {
  id: ROOM, room_code: "ZK4P", status: "waiting", current_round: 0, phase: "starting", phase_started_at: iso(NOW), round_count: 6, disbanded_at: null,
  round_order: ["breaker", "hover", "rally", "tilt", "snake", "orbit"], puzzles_public: ["breaker", "hover", "rally", "tilt", "snake", "orbit"].map((t) => puzzleFor(t)), selected_categories: [],
};
const lobby = buildTvView(duel as never, players as never, [] as never, NOW);

if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-tv-connect", buildId: "tv-connect" });
const browser = await chromium.launch({ executablePath: chromiumPath() });
try {
  for (const [w, h] of SIZES) {
    const tag = `${w}×${h}`;
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await context.addInitScript(DEVICE_INIT);
    const page = await context.newPage();
    await page.addInitScript(() => {
      const win = window as unknown as Record<string, unknown>;
      win["__harness"] = { puzzles: {}, verdict: { isCorrect: true, score: 0 }, latencyMs: 0, submissions: [], verdictAt: null, search: { code: "K7MQ3X" } };
      win["__harnessTvFail"] = true;
      win["__harnessNow"] = 0;
    });
    await page.goto(`${server.origin}/safe-area.html?mode=tv`, { timeout: 180_000 });
    await page.waitForSelector("[data-tv-entry]", { timeout: 60_000 });
    // The first poll has failed by now (sign-in settles at once on the harness), and a second may be under way: never the line yet.
    await page.waitForTimeout(600);
    check((await page.locator("[data-tv-connect]").count()) === 0, `${tag}: no line after the first failed poll`);
    // Then the line after TV_FAILS_BEFORE_LINE failed polls (one a TV_POLL_MS).
    const t0 = Date.now();
    await page.waitForSelector("[data-tv-connect]", { timeout: (TV_FAILS_BEFORE_LINE + 3) * TV_POLL_MS });
    const after = Date.now() - t0;
    check(after >= (TV_FAILS_BEFORE_LINE - 2) * TV_POLL_MS - 600, `${tag}: the line waits for ${TV_FAILS_BEFORE_LINE} failed polls, not one (${after} ms after the first)`);
    check((await page.locator("[data-tv-connect]").innerText()).trim() === TV_CONNECT_LINE, `${tag}: it says "${TV_CONNECT_LINE}"`);
    const box = await page.evaluate(() => {
      const el = document.querySelector("[data-tv-connect]") as HTMLElement;
      const r = el.getBoundingClientRect();
      const de = document.documentElement; // font: the entry's own zoom (tv.css) grows it on a big screen, so it is measured as drawn
      return { l: r.left, t: r.top, r: r.right, b: r.bottom, font: parseFloat(getComputedStyle(el).fontSize) * (r.height / el.offsetHeight), scrolls: de.scrollHeight > de.clientHeight + 1 || de.scrollWidth > de.clientWidth + 1, vw: innerWidth, vh: innerHeight, wraps: el.getClientRects().length };
    });
    check(box.l >= 0 && box.t >= 0 && box.r <= box.vw && box.b <= box.vh, `${tag}: the line is inside the screen`);
    check(!box.scrolls, `${tag}: nothing scrolls`);
    if (w === 1920) check(box.font >= 28, `${tag}: the line is ${box.font} px (28 or more to read from the sofa)`);
    check((await page.locator("[data-tv-refusal]").count()) === 0, `${tag}: it isn't shown as a refused code`);
    if (SHOTS) writeFileSync(`${SHOTS}/tv-cant-connect-${w}x${h}.png`, await page.screenshot());
    // Still trying behind the line: when requests answer, the line goes and the room shows.
    await page.evaluate((v) => {
      const win = window as unknown as Record<string, unknown>;
      win["__harnessTvFail"] = false;
      win["__harnessTv"] = v;
      win["__harnessNow"] = (v as { serverNowMs: number }).serverNowMs;
    }, lobby as never);
    await page.waitForSelector("[data-tv-screen]", { timeout: 3 * TV_POLL_MS + 5000 });
    check((await page.locator("[data-tv-connect]").count()) === 0, `${tag}: the TV kept polling, and the line goes when the room answers`);
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}
if (failed) {
  console.log(`FAIL: tv-connect-check: ${failed} failed`);
  process.exit(1);
}
console.log("PASS: the room TV that can't connect shows its plain line after a few failed polls, keeps trying, and shows the room once it answers.");
