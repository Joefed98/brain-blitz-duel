/**
 * Games audit, Dec 2026 (report only; not a check). Headless Chromium against the local production build
 * (games-env.ts: http://127.0.0.1:4494, the server-fn harness's PostgreSQL behind it). For each game and level:
 *   1. its page (/practice?page=<id>) with the level chosen on the device: the seconds, the level section's words,
 *      the lever picture's kind, a frame and a layout scan;
 *   2. its "How to play" sheet from the page: the Levels block and the level note;
 *   3. its full intro (/practice?game=<id>): goal / how / score text, demo or still, a frame and a layout scan;
 *   4. Ready, then 6 s of scripted real input (taps across the board and a few swipes, through the touchscreen and the
 *      mouse), the timer read at 1 s and 5 s (a stuck clock), a mid-round frame and a layout scan;
 *   5. time-up (the page clock fast-forwarded past the round, as scripts/shots/capture.ts does), the server's grade
 *      response read off the wire, the reveal's shown score, its breakdown lines and the phone's claimed arcade score;
 *   6. every console error, page error and failed or refused request on the way.
 * Writes <out>/<game>-<level>-<w>x<h>.json and frames <out>/frames/<game>-<level>-<w>x<h>-<step>.png.
 *   bun scripts/audit-dec-2026/games-browse.ts <game…> [--levels=normal,easy,…] [--size=390x844] [--out=<dir>]
 *       [--steps=page,help,intro,round]
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { chromium, type Page } from "playwright";
import { fromJSON } from "seroval";

import { levelsOf } from "../../src/lib/levels/gameLevels";
import type { Level } from "../../src/lib/levels/levels";

const args = process.argv.slice(2);
const opt = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const ORIGIN = opt("url") ?? "http://127.0.0.1:4494";
const OUT = opt("out") ?? "/tmp/games-browse";
const [W, H] = (opt("size") ?? "390x844").split("x").map(Number) as [number, number];
const STEPS = new Set((opt("steps") ?? "page,help,intro,round").split(","));
const LEVELS = opt("levels")?.split(",") as Level[] | undefined;
const games = args.filter((a) => !a.startsWith("--"));
/** The production build names its server functions by hash: read the names from the build's resolver. */
const FN_NAMES = new Map<string, string>();
for (const f of readdirSync(".output/server").filter((n) => n.includes("server-fn-resolver")))
  for (const m of readFileSync(`.output/server/${f}`, "utf8").matchAll(/"([0-9a-f]{64})":\{functionName:`([A-Za-z0-9_]+)`/g)) FN_NAMES.set(m[1]!, m[2]!);
mkdirSync(`${OUT}/frames`, { recursive: true });

const REVEAL = "[data-reveal-score]:not([data-reveal-score=pending]), [data-arcade-reveal]";

/** In-page layout scan (section 4): small text, ellipses, cut-off text, controls near the bottom, overlapping
 *  controls, low contrast. Canvas art is not read. */
const SCAN = `(() => {
  const vw = innerWidth, vh = innerHeight;
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05 && !el.closest('[aria-hidden=true]') ? r : null; };
  const parse = (c) => { const m = c.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.backgroundImage && cs.backgroundImage !== 'none') return null; const c = parse(cs.backgroundColor); if (c && c.a > 0.9) return c; } return { r: 7, g: 7, b: 10, a: 1 }; };
  const name = (el) => (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().replace(/\\s+/g, ' ').slice(0, 50);
  const small = [], ellipsis = [], cut = [], nearBottom = [], overlap = [], lowContrast = [];
  const seen = new Set();
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg, canvas, script, style, [data-launch-splash]')) continue;
    const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(' ');
    if (!own) continue;
    const r = vis(el); if (!r) continue;
    if (r.bottom < 0 || r.top > vh) continue;
    const cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize);
    if (fs < 11 && !seen.has(own)) { small.push({ text: own.slice(0, 40), px: +fs.toFixed(1) }); seen.add(own); }
    if (own.includes('\\u2026') || own.endsWith('...')) ellipsis.push({ text: own.slice(0, 60), kind: 'character' });
    if (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) ellipsis.push({ text: own.slice(0, 60), kind: 'cut by CSS' });
    if (r.right > vw + 1 || r.left < -1) cut.push({ text: own.slice(0, 40), left: Math.round(r.left), right: Math.round(r.right) });
    const fg = parse(cs.color); const bg = bgOf(el);
    if (fg && bg) { const a = lum(fg), b = lum(bg); const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (ratio < (fs >= 18 ? 3 : 4.5)) lowContrast.push({ text: own.slice(0, 40), ratio: +ratio.toFixed(2), px: fs }); }
  }
  const controls = [...document.querySelectorAll('button, a[href], [role=button], [role=radio], [role=tab], input, [role=switch]')].map((el) => [el, vis(el)]).filter(([, r]) => r && r.bottom > 0 && r.top < vh);
  for (const [el, r] of controls) if (vh - r.bottom < 12) nearBottom.push({ name: name(el), gap: Math.round(vh - r.bottom) });
  for (let i = 0; i < controls.length; i++) for (let j = i + 1; j < controls.length; j++) {
    const [a, ra] = controls[i], [b, rb] = controls[j];
    if (a.contains(b) || b.contains(a)) continue;
    const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
    if (w > 2 && h > 2) overlap.push({ a: name(a), b: name(b), w: Math.round(w), h: Math.round(h) });
  }
  const arena = document.querySelector('[data-game-arena]');
  const ar = arena && arena.getBoundingClientRect();
  return { small: small.slice(0, 20), ellipsis: ellipsis.slice(0, 20), cut: cut.slice(0, 20), nearBottom, overlap: overlap.slice(0, 20), lowContrast: lowContrast.slice(0, 20), arena: ar ? [Math.round(ar.left), Math.round(ar.top), Math.round(ar.width), Math.round(ar.height)] : null, scrollH: document.scrollingElement.scrollHeight, vh };
})()`;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium" });

async function runOne(game: string, level: Level): Promise<any> {
  const tag = `${game}-${level}-${W}x${H}`;
  const result: any = { game, level, size: `${W}x${H}`, console: [], pageErrors: [], failed: [], steps: {} };
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await ctx.route(/challenges\.cloudflare\.com/, (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: "window.turnstile={render:function(el,o){setTimeout(function(){o.callback('XXXX.DUMMY.TOKEN.XXXX')},300);return 't1'},remove:function(){},reset:function(){}};" }));
  await ctx.route(/fonts\.googleapis\.com|fonts\.gstatic\.com|sentry|tally\.so/, (r) => r.abort());
  await ctx.addInitScript(`try {
    localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: Date.now(), version: 1}));
    localStorage.setItem('duelz-levels:v1', JSON.stringify({ catalogue: ${JSON.stringify(level)}, games: {} }));
    localStorage.setItem('duelz-level-intro:v1', new Date().toISOString());
    localStorage.setItem('duelz-first-open:v1', '1');
  } catch {}`);
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") result.console.push(m.text().slice(0, 240)); });
  page.on("pageerror", (e) => result.pageErrors.push(String(e.message).split("\n")[0]!.slice(0, 240)));
  page.on("requestfailed", (r) => { const u = r.url(); if (!/fonts\.g|sentry|tally|\/sounds\/|\/music\//.test(u)) result.failed.push(`${r.failure()?.errorText} ${u.slice(0, 120)}`); });
  let grade: { request?: string; response?: string; status?: number } = {};
  page.on("response", async (resp) => {
    const u = resp.url();
    if (resp.status() >= 400 && !/fonts\.g|sentry|tally/.test(u)) result.failed.push(`${resp.status()} ${u.slice(0, 140)}`);
    if (u.includes("/_serverFn/")) {
      const fn = FN_NAMES.get(u.split("/_serverFn/")[1]!.split("?")[0]!) ?? "";
      if (/^practiceGradeFn/.test(fn)) {
        grade = { request: resp.request().postData() ?? "", status: resp.status(), response: await resp.text().catch(() => "") };
      }
    }
  });
  const shot = (step: string) => page.screenshot({ path: `${OUT}/frames/${tag}-${step}.png` }).catch(() => {});
  try {
    if (STEPS.has("page")) {
      await page.goto(`${ORIGIN}/practice?page=${game}`, { timeout: 90_000 });
      await page.locator("[data-game-page-play]").first().waitFor({ timeout: 60_000 });
      await sleep(1500);
      result.steps.page = await page.evaluate(() => ({
        seconds: document.querySelector("[data-game-seconds]")?.getAttribute("data-game-seconds"),
        level: document.querySelector("[data-game-page-level]")?.getAttribute("data-game-page-level"),
        levelText: (document.querySelector("[data-game-page-level]") as HTMLElement | null)?.innerText.replace(/\s+/g, " ").trim(),
        lever: document.querySelector("[data-lever-picture]")?.getAttribute("data-lever-kind"),
        goal: (document.querySelector(".gm-page-goal") as HTMLElement | null)?.innerText,
      }));
      result.steps.pageScan = await page.evaluate(SCAN);
      await shot("page");
      if (STEPS.has("help")) {
        await page.locator("[data-game-page-help]").first().click();
        await page.locator("[data-help-sheet]").first().waitFor({ timeout: 10_000 });
        await sleep(500);
        result.steps.help = await page.evaluate(() => ({
          levels: (document.querySelector("[data-help-levels]") as HTMLElement | null)?.innerText.replace(/\s+/g, " ").trim(),
          note: (document.querySelector("[data-help-level-note]") as HTMLElement | null)?.innerText.replace(/\s+/g, " ").trim(),
          text: (document.querySelector("[data-help-sheet]") as HTMLElement | null)?.innerText.replace(/\s+/g, " ").trim().slice(0, 3000),
        }));
        await shot("help");
      }
    }
    if (STEPS.has("intro") || STEPS.has("round")) {
      await page.clock.install();
      await page.goto(`${ORIGIN}/practice?game=${encodeURIComponent(game)}`, { timeout: 90_000 });
      const ready = page.getByRole("button", { name: /^Ready/ }).first();
      await ready.waitFor({ timeout: 90_000 });
      await sleep(2500);
      result.steps.intro = await page.evaluate(() => ({
        demo: document.querySelector("[data-intro-demo]")?.getAttribute("data-intro-demo"),
        still: !!document.querySelector("[data-intro-still] *"),
        text: (document.querySelector(".round-instructions, [data-round-intro]") as HTMLElement | null)?.innerText.replace(/\s+/g, " ").trim().slice(0, 2000),
      }));
      result.steps.introScan = await page.evaluate(SCAN);
      await shot("intro");
      if (STEPS.has("round")) {
        await ready.click({ timeout: 20_000 });
        const t0 = Date.now();
        await page.locator("[data-game-stage]").first().waitFor({ timeout: 60_000 });
        result.steps.stageMs = Date.now() - t0;
        await sleep(1000);
        const timer = () => page.evaluate(() => document.querySelector("[role=timer]")?.getAttribute("aria-label") ?? null);
        const t1 = await timer();
        const box = await page.locator("[data-game-arena], [data-game-stage]").first().boundingBox();
        if (box) {
          for (let i = 0; i < 12; i++) {
            const x = box.x + box.width * (0.15 + 0.7 * ((i * 37) % 10) / 9);
            const y = box.y + box.height * (0.2 + 0.6 * ((i * 53) % 10) / 9);
            await page.touchscreen.tap(x, y).catch(() => {});
            await sleep(180);
            if (i % 4 === 3) {
              await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.6);
              await page.mouse.down();
              await page.mouse.move(box.x + box.width * (i % 8 === 3 ? 0.2 : 0.8), box.y + box.height * 0.35, { steps: 6 });
              await page.mouse.up();
            }
          }
        }
        const t2 = await timer();
        result.steps.timer = [t1, t2];
        result.steps.playScan = await page.evaluate(SCAN);
        await shot("play");
        await page.clock.fastForward(200_000);
        for (let i = 0; i < 400 && !(await page.locator(REVEAL).count()); i++) await page.clock.runFor(500);
        await page.locator(REVEAL).first().waitFor({ timeout: 60_000 });
        await page.clock.runFor(4000);
        await sleep(800);
        result.steps.reveal = await page.evaluate(() => ({
          shown: document.querySelector("[data-reveal-score]")?.getAttribute("data-reveal-score"),
          lines: [...document.querySelectorAll("[data-reveal-breakdown] [data-line]")].map((e) => (e as HTMLElement).getAttribute("data-line")),
          breakdownText: (document.querySelector("[data-reveal-breakdown]") as HTMLElement | null)?.innerText.replace(/\s+/g, " ").trim().slice(0, 800),
          text: (document.querySelector("[data-reveal-screen], main") as HTMLElement | null)?.innerText.replace(/\s+/g, " ").trim().slice(0, 1500),
          picture: !!document.querySelector("[data-run-picture], [data-reveal-board], canvas"),
        }));
        result.steps.revealScan = await page.evaluate(SCAN);
        await shot("reveal");
        const decode = (t?: string) => {
          try {
            if (!t) return null;
            const j = JSON.parse(t);
            return fromJSON(j && "t" in j && typeof j.t === "object" && "f" in j ? j : { t: j.t && typeof j.t === "object" && !("i" in j) ? j.t : j, f: 31, m: [] }) as any;
          } catch (e) { return { decodeError: String(e) }; }
        };
        const res = decode(grade.response);
        const req = decode(grade.request);
        const answer = String(req?.t?.data?.answer ?? req?.data?.answer ?? req?.answer ?? "");
        result.steps.grade = {
          status: grade.status,
          serverScore: res?.result?.score ?? null,
          isCorrect: res?.result?.isCorrect ?? null,
          error: res?.error ?? null,
          // The phone's own arcade score: the client counters after "~" (diagnostics.ts) carry score=N.
          claimed: answer.match(/~(?:[^~]*;)?score=(-?\d+)/)?.[1] ?? answer.match(/"claimedScore":(-?\d+)/)?.[1] ?? null,
          answerHead: answer.slice(0, 200),
          decoded: !!res,
        };
      }
    }
  } catch (e) {
    result.error = String((e as Error).message).split("\n")[0]!.slice(0, 300);
    await shot("error");
  }
  await ctx.close();
  writeFileSync(`${OUT}/${tag}.json`, JSON.stringify(result));
  return result;
}

for (const game of games) {
  for (const level of levelsOf(game).filter((l) => !LEVELS || LEVELS.includes(l))) {
    const t0 = Date.now();
    const r = await runOne(game, level);
    const g = r.steps.grade;
    console.log(`${game.padEnd(12)} ${level.padEnd(6)} ${((Date.now() - t0) / 1000).toFixed(0)}s ${r.error ? "ERROR " + r.error : "ok"} shown=${r.steps.reveal?.shown} server=${g?.serverScore} claimed=${g?.claimed} timer=${JSON.stringify(r.steps.timer)} pageErr=${r.pageErrors.length} console=${r.console.length} failed=${r.failed.length}`);
  }
}
await browser.close();
