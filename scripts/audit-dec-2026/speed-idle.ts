/**
 * Speed audit (Dec 2026), report only: pages left alone. Counts, over 30 s on a settled page, the animation frames
 * the page asked for, the timer callbacks that ran (setTimeout / setInterval, from a counting wrapper installed
 * before the app loads), network requests, and DOM changes; then the same with the page hidden (visibilitychange
 * with document.hidden true; the app's own hidden handling, not the browser's throttling, which headless does not do).
 *   bun scripts/audit-dec-2026/speed-idle.ts [--seconds=30]
 */
import { closeBrowser, newSession, ORIGIN, PHONE_M, sleep } from "./speed-lib";

const SECONDS = Number(process.argv.find((a) => a.startsWith("--seconds="))?.slice(10) ?? 30);
const COUNT = `(() => {
  const C = (window.__idle = { raf: 0, timeouts: 0, intervals: 0, fetches: 0, sources: {} });
  const where = () => { const s = (new Error().stack || '').split('\\n')[3] || ''; const m = /assets\\/([A-Za-z0-9_.-]+?)-[A-Za-z0-9_-]{8}\\.js/.exec(s); return m ? m[1] : 'other'; };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf((t) => { C.raf++; return cb(t); });
  const st = window.setTimeout.bind(window);
  window.setTimeout = (cb, ms, ...a) => { const w = where(); return st((...x) => { C.timeouts++; C.sources[w] = (C.sources[w] || 0) + 1; if (typeof cb === 'function') cb(...x); }, ms, ...a); };
  const si = window.setInterval.bind(window);
  window.setInterval = (cb, ms, ...a) => { const w = where(); return si((...x) => { C.intervals++; C.sources[w] = (C.sources[w] || 0) + 1; if (typeof cb === 'function') cb(...x); }, ms, ...a); };
  const f = window.fetch.bind(window);
  window.fetch = (...a) => { C.fetches++; return f(...a); };
  window.__hide = (h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => h ? 'hidden' : 'visible' }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event(h ? 'pagehide' : 'pageshow')); };
})();`;
const PAGES = ["/", "/practice", "/practice?page=orbit", "/tournaments", "/profile", "/leaderboards", "/daily?kind=puzzle", "/challenges", "/settings"];
type Snap = { raf: number; timeouts: number; intervals: number; fetches: number; sources: Record<string, number> };
console.log(`page | visible: frames/s, timer callbacks/s, requests, DOM changes, top timer sources | hidden: frames/s, timers/s, requests`);
for (const path of PAGES) {
  const s = await newSession({ device: PHONE_M, init: COUNT + "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: Date.now(), version: 1}))" });
  try {
    await s.page.goto(`${ORIGIN}${path}`);
    await sleep(8000);
    const snap = () => s.page.evaluate(() => JSON.parse(JSON.stringify((window as unknown as { __idle: Snap }).__idle)) as Snap);
    const muts = () => s.page.evaluate(() => (window as unknown as { __speed: { muts: number[] } }).__speed.muts.length);
    const a = await snap(); const ma = await muts(); s.resetBytes();
    await sleep(SECONDS * 1000);
    const b = await snap(); const mb = await muts(); const reqV = s.bytes().requests;
    await s.page.evaluate(() => (window as unknown as { __hide: (h: boolean) => void }).__hide(true));
    await sleep(2000);
    const c = await snap(); s.resetBytes();
    await sleep(SECONDS * 1000);
    const d = await snap(); const reqH = s.bytes().requests;
    const src = Object.entries(b.sources).map(([k, v]) => [k, v - (a.sources[k] ?? 0)] as [string, number]).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k, v]) => `${k}:${(v / SECONDS).toFixed(1)}/s`).join(" ");
    const hsrc = Object.entries(d.sources).map(([k, v]) => [k, v - (c.sources[k] ?? 0)] as [string, number]).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k, v]) => `${k}:${(v / SECONDS).toFixed(1)}/s`).join(" ");
    console.log(`${path} | ${((b.raf - a.raf) / SECONDS).toFixed(1)} fps, ${((b.timeouts + b.intervals - a.timeouts - a.intervals) / SECONDS).toFixed(1)}/s, ${reqV} req, ${mb - ma} DOM, ${src} | ${((d.raf - c.raf) / SECONDS).toFixed(1)} fps, ${((d.timeouts + d.intervals - c.timeouts - c.intervals) / SECONDS).toFixed(1)}/s, ${reqH} req ${hsrc}`);
  } catch (e) {
    console.log(`${path}: ${(e as Error).message.slice(0, 120)}`);
  } finally {
    await s.ctx.close();
  }
}
await closeBrowser();
