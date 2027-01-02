/**
 * Return to Sender's blink on the real play screen (senderRev 3): a tool, not a check (sender-blink-check runs the same code without a browser).
 * It plays Practice rounds with real touch events of many lengths, on a processor as fast as this one and on one slowed down, and reads
 * from the running game whether each thumb off was taken as a blink or a lift. What it should have been is the touch events' own times.
 *
 *   bun scripts/staged-demos-serve.ts 5397        the built app on a throwaway database, in another terminal
 *   bun scripts/sender-blink-phone.ts [slower=1] [rounds=2] [--url=http://127.0.0.1:5397]
 */
import { chromium } from "playwright";

import { ONBOARDING_KEY } from "../src/lib/onboarding";
import { SENDER_BLINK_MS, VOLLEY_READY } from "../src/lib/arcade/senderVolley";

const nums = process.argv.slice(2).filter((a) => /^\d+$/.test(a)).map(Number);
const [slower, rounds] = [nums[0] ?? 1, nums[1] ?? 2];
const SECONDS = 24;
const url = process.argv.find((a) => a.startsWith("--url="))?.slice(6) ?? "http://127.0.0.1:5397";

const PAGE = `(() => {
  const region = document.querySelector("[data-game-region]");
  const fiberOf = (el) => { const k = Object.keys(el).find((x) => x.startsWith("__reactFiber$")); return k ? el[k] : null; };
  const refsOf = (f) => { const out = []; for (let h = f.memoizedState; h; h = h.next) if (h.memoizedState && typeof h.memoizedState === "object" && "current" in h.memoizedState) out.push(h.memoizedState); return out; };
  let ref = null;
  const state = () => {
    if (ref && ref.current && typeof ref.current.tick === "number") return ref.current;
    for (const el of region.querySelectorAll("canvas, [data-game-arena], [data-play-area]"))
      for (let f = fiberOf(el); f; f = f.return) {
        const hit = typeof f.type === "function" || (f.type && f.type.render) ? refsOf(f).find((r) => r.current && typeof r.current === "object" && !(r.current instanceof Node) && typeof r.current.tick === "number") : null;
        if (hit) { ref = hit; return ref.current; }
      }
    return null;
  };
  const w = (window.__blink = { state, offs: [], moments: new Map(), frames: [], up: null });
  const look = (e) => {
    const s = state();
    if (!s) return;
    if (e.type === "pointerup") w.up = { at: e.timeStamp, tick: s.tick, well: s.well ? s.well.id : 0, held: s.held.length, ready: s.held.filter((m) => m.swept >= ${VOLLEY_READY} * 1.05).length, off: s.well ? s.well.off : 0 };
    else if (w.up) { w.offs.push({ ...w.up, ms: e.timeStamp - w.up.at, late: performance.now() - e.timeStamp, back: s.tick }); w.up = null; }
  };
  addEventListener("pointerdown", look, true);
  addEventListener("pointerup", look, true);
  let last = performance.now();
  const each = () => {
    const now = performance.now();
    w.frames.push(now - last);
    last = now;
    const s = state();
    if (s) for (const m of s.moments) if (m.k === "blink" || m.k === "lift" || m.k === "well") w.moments.set(m.t + m.k, { t: m.t, k: m.k, n: m.n });
    requestAnimationFrame(each);
  };
  requestAnimationFrame(each);
})()`;

const browser = await chromium.launch({ executablePath: process.env["CHROMIUM"] ?? "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let wrong = 0;
for (let n = 0; n < rounds; n++) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await context.addInitScript((key) => localStorage.setItem(key, "1"), ONBOARDING_KEY);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await page.goto(`${url}/practice?game=sender`, { waitUntil: "domcontentloaded" });
  const start = page.getByRole("button", { name: /^(Ready|Play)$/ }).first();
  await start.waitFor({ timeout: 60_000 });
  await page.waitForTimeout(800);
  await start.click();
  await page.locator("[data-game-region] canvas").first().waitFor({ state: "attached", timeout: 30_000 });
  await page.evaluate(PAGE);
  await page.waitForFunction("window.__blink.state()");
  if (slower > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: slower });
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type !== "touchEnd" ? [{ x, y, id: 1, radiusX: 6, radiusY: 6, force: 1 }] : [] });
  const box = (await page.locator("[data-game-region] canvas").first().boundingBox())!;
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  /** What the thumb can see: whether it is over, how many are ready, and where the next missile will come past (world px across). */
  const look = () =>
    page.evaluate(`(() => {
      const s = window.__blink.state();
      if (!s || s.ended) return { over: true, ready: 0, x: 195 };
      const sky = s.falling.filter((m) => !m.loose && m.y < 470 * 256).sort((a, b) => b.y - a.y);
      return { over: false, ready: s.held.filter((m) => m.swept > ${VOLLEY_READY} * 1.1).length, held: s.held.length, x: sky.length ? sky[0].x / 256 : 195 };
    })()`) as Promise<{ over: boolean; ready: number; held: number; x: number }>;
  let x = 195;
  const spot = () => [box.x + (box.width * (x + Math.random() * 12)) / 390, box.y + (box.height * (540 + Math.random() * 12)) / 780] as const;
  await touch("touchStart", ...spot());
  const began = Date.now();
  while (Date.now() - began < SECONDS * 1000) {
    const s = await look();
    if (s.over) break;
    if (!s.ready) {
      // Nothing to throw yet: under the next one.
      if (!s.held && Math.abs(s.x - x) > 40) {
        x = Math.max(60, Math.min(330, s.x));
        await touch("touchMove", ...spot());
      }
      await wait(30);
      continue;
    }
    const blink = Math.random() < 0.65;
    await touch("touchEnd");
    await wait(blink ? 25 + Math.random() * 165 : 215 + Math.random() * 300);
    if (!blink) x = Math.max(60, Math.min(330, (await look()).x));
    await touch("touchStart", ...spot());
    await wait(60);
  }
  // The last one is given time to show what it was.
  await wait(1200);
  const got = (await page.evaluate("({ offs: window.__blink.offs, moments: [...window.__blink.moments.values()], frames: window.__blink.frames })")) as {
    offs: { ms: number; tick: number; back: number; held: number; ready: number; well: number; off: number; late: number }[];
    moments: { t: number; k: string; n: number }[];
    frames: number[];
  };
  const tally = { blinks: 0, lifts: 0, close: 0 };
  const bad: string[] = [];
  got.offs.forEach((o, i) => {
    if (!o.well || o.off || !o.ready) return;
    const until = got.offs[i + 1]?.tick ?? Infinity;
    const mine = got.moments.filter((m) => m.t > o.tick && m.t <= until);
    const blink = mine.some((m) => m.k === "blink");
    // Lifted: what was left went at once, or a new well opened when the thumb came back.
    const lift = mine.some((m) => (m.k === "lift" && m.n > 0) || m.k === "well");
    if (Math.abs(o.ms - SENDER_BLINK_MS) < 1) tally.close++;
    else if (o.ms < SENDER_BLINK_MS) {
      tally.blinks++;
      if (!blink || lift) bad.push(`a blink of ${o.ms.toFixed(0)} ms read as ${lift ? "a lift" : "nothing"}`);
    } else {
      tally.lifts++;
      if (!lift || blink) bad.push(`a lift of ${o.ms.toFixed(0)} ms read as ${blink ? "a blink" : "nothing"}`);
    }
  });
  const frames = got.frames.sort((a, b) => a - b);
  wrong += bad.length;
  console.log(`slowed ${slower}x, round ${n + 1}: ${tally.blinks} blinks and ${tally.lifts} lifts made with something to throw, ${bad.length} misread ${bad.join("; ")}(frames ${frames[frames.length >> 1]?.toFixed(0)} ms at the middle, ${frames[Math.floor(frames.length * 0.99)]?.toFixed(0)} ms at the slowest hundredth; touches ${Math.max(0, ...got.offs.map((o) => o.late)).toFixed(0)} ms late at worst)`);
  await context.close();
}
await browser.close();
process.exit(wrong ? 1 : 0);
