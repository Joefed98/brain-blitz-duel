/**
 * Speed audit (Dec 2026), report only: shared browser helpers for the speed-*.ts measuring scripts.
 * Runs against the environment speed-env.ts starts (http://127.0.0.1:4494). Headless Chromium, CDP throttling.
 */
import { chromium, type Browser, type BrowserContext, type CDPSession, type Page } from "playwright";

export const ORIGIN = process.env.SPEED_ORIGIN ?? "http://127.0.0.1:4494";
/** Reading joulz.uk's public pages only: every call that could make data there (Supabase, server functions, the
 *  CSP report, Turnstile, the service worker, beacons) is refused or stubbed, so only the static files load. */
export const LIVE = ORIGIN.startsWith("https://");

export type Net = "fast" | "3g" | "poor";
/** DevTools' "Fast 3G" (1.6 Mbit/s × 0.9 down, 750 kbit/s × 0.9 up, 150 ms × 3.75 RTT), and a poor link
 *  (400 kbit/s down, 200 up, 1.5 s RTT). CDP cannot drop packets for HTTP, so "poor" has no loss; failures are
 *  measured separately by aborting requests. */
export const NETS: Record<Net, { latency: number; downloadThroughput: number; uploadThroughput: number } | null> = {
  fast: null,
  "3g": { latency: 562.5, downloadThroughput: (1.6 * 1024 * 1024 * 0.9) / 8, uploadThroughput: (750 * 1024 * 0.9) / 8 },
  poor: { latency: 1500, downloadThroughput: (400 * 1024) / 8, uploadThroughput: (200 * 1024) / 8 },
};

export interface Device {
  w: number;
  h: number;
  dpr: number;
  mobile: boolean;
}
export const PHONE_S: Device = { w: 375, h: 667, dpr: 2, mobile: true };
export const PHONE_M: Device = { w: 390, h: 844, dpr: 3, mobile: true };
export const DESKTOP: Device = { w: 1440, h: 900, dpr: 1, mobile: false };

let browser: Browser | null = null;
export async function getBrowser(): Promise<Browser> {
  browser ??= await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--disable-features=PaintHolding"] });
  return browser;
}
export async function closeBrowser(): Promise<void> {
  await browser?.close();
  browser = null;
}

/** Turnstile stands in here (challenges.cloudflare.com is not reachable from this machine): a token after `ms`. */
export const TURNSTILE_MS = 700;
const FAKE_TURNSTILE = (ms: number) => `window.turnstile={render:function(el,o){var id='t'+Math.random();setTimeout(function(){o.callback('XXXX.DUMMY.TOKEN.XXXX')},${ms});return id},remove:function(){},reset:function(){}};`;

const OBSERVERS = `(() => {
  const S = (window.__speed = { t0: performance.timeOrigin, fcp: null, lcp: null, cls: 0, shifts: [], longTasks: [], events: [], muts: [], skeletonSeen: false, spinnerSeen: false, hydratedAt: null });
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') S.fcp = e.startTime; }).observe({ type: 'paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) S.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { S.cls += e.value; S.shifts.push([Math.round(e.startTime), +e.value.toFixed(4), (e.sources||[]).map(s => s.node && s.node.nodeName ? (s.node.className && s.node.className.baseVal === undefined ? String(s.node.className).slice(0,60) : s.node.nodeName) : '?').slice(0,3)]); } }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) S.longTasks.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) S.events.push([e.name, Math.round(e.startTime), Math.round(e.duration), Math.round(e.processingStart - e.startTime), Math.round(e.processingEnd - e.processingStart)]); }).observe({ type: 'event', buffered: true, durationThreshold: 16 });
  } catch (e) {}
  const mo = new MutationObserver((list) => {
    const now = performance.now();
    for (const m of list) {
      const el = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      if (!el || el.closest('[data-launch-splash], script, style, head')) continue;
      S.muts.push(Math.round(now));
      break;
    }
    if (!S.skeletonSeen && document.querySelector('[data-skeleton-screen], .jz-skel, .jz-skeleton, [aria-busy="true"]')) S.skeletonSeen = true;
    if (!S.spinnerSeen && document.querySelector('.animate-spin, [data-spinner]')) S.spinnerSeen = true;
    if (S.muts.length > 4000) S.muts.splice(0, 2000);
  });
  const start = () => mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'data-state', 'aria-busy'] });
  if (document.documentElement) start(); else document.addEventListener('DOMContentLoaded', start);
  const hyd = () => {
    const el = document.querySelector('a[href], button');
    if (el && Object.keys(el).some((k) => k.startsWith('__reactFiber') || k.startsWith('__reactProps'))) { S.hydratedAt = Math.round(performance.now()); return; }
    requestAnimationFrame(hyd);
  };
  requestAnimationFrame(hyd);
})();`;

export interface Session {
  ctx: BrowserContext;
  page: Page;
  cdp: CDPSession;
  bytes: () => { requests: number; transfer: number; byType: Record<string, number> };
  resetBytes: () => void;
  requestsLog: { url: string; type: string; size: number; start: number; end: number; status: number }[];
}

export async function newSession(opts: { device: Device; net?: Net; cpu?: number; turnstileMs?: number; storageState?: string; init?: string }): Promise<Session> {
  const b = await getBrowser();
  const ctx = await b.newContext({
    serviceWorkers: LIVE || process.env.SPEED_NO_SW ? "block" : "allow",
    viewport: { width: opts.device.w, height: opts.device.h },
    deviceScaleFactor: opts.device.dpr,
    isMobile: opts.device.mobile,
    hasTouch: opts.device.mobile,
    storageState: opts.storageState,
    userAgent: opts.device.mobile
      ? "Mozilla/5.0 (Linux; Android 13; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
      : undefined,
  });
  // Playwright turns the HTTP cache off while any route is set: SPEED_NO_ROUTES (local only) keeps it on.
  if (!process.env.SPEED_NO_ROUTES || LIVE) await ctx.route(/challenges\.cloudflare\.com/, (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: FAKE_TURNSTILE(opts.turnstileMs ?? TURNSTILE_MS) }));
  if (!process.env.SPEED_NO_ROUTES || LIVE) await ctx.route(process.env.SPEED_ALLOW_GFONTS ? /sentry|tally\.so/ : /fonts\.googleapis\.com|fonts\.gstatic\.com|sentry|tally\.so/, (r) => r.abort());
  if (LIVE) {
    await ctx.route(/supabase\.(co|in)|\/_serverFn|\/csp-report|\/sw\.js|\/api\//, (r) => r.abort());
    await ctx.addInitScript("navigator.sendBeacon = () => true;");
  }
  await ctx.addInitScript(OBSERVERS);
  if (opts.init) await ctx.addInitScript(opts.init);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  if (opts.net && NETS[opts.net]) await cdp.send("Network.emulateNetworkConditions", { offline: false, ...NETS[opts.net]! });
  if (opts.cpu && opts.cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: opts.cpu });
  const reqs = new Map<string, { url: string; type: string; start: number }>();
  const log: Session["requestsLog"] = [];
  let requests = 0;
  let transfer = 0;
  const byType: Record<string, number> = {};
  cdp.on("Network.requestWillBeSent", (e) => {
    reqs.set(e.requestId, { url: e.request.url, type: e.type ?? "Other", start: e.timestamp });
  });
  const statusOf = new Map<string, number>();
  cdp.on("Network.responseReceived", (e) => statusOf.set(e.requestId, e.response.status));
  cdp.on("Network.loadingFinished", (e) => {
    const r = reqs.get(e.requestId);
    requests++;
    transfer += e.encodedDataLength;
    const t = r?.type ?? "Other";
    byType[t] = (byType[t] ?? 0) + e.encodedDataLength;
    if (r) log.push({ url: r.url, type: t, size: e.encodedDataLength, start: r.start, end: e.timestamp, status: statusOf.get(e.requestId) ?? 0 });
  });
  return {
    ctx,
    page,
    cdp,
    requestsLog: log,
    bytes: () => ({ requests, transfer, byType: { ...byType } }),
    resetBytes: () => {
      requests = 0;
      transfer = 0;
      for (const k of Object.keys(byType)) delete byType[k];
      log.length = 0;
    },
  };
}

export interface SpeedState {
  fcp: number | null;
  lcp: number | null;
  cls: number;
  shifts: [number, number, string[]][];
  longTasks: [number, number][];
  events: [string, number, number, number, number][];
  muts: number[];
  skeletonSeen: boolean;
  spinnerSeen: boolean;
  hydratedAt: number | null;
}
export const speedState = (page: Page): Promise<SpeedState> => page.evaluate(() => (window as unknown as { __speed: SpeedState }).__speed);

/** The last DOM change before `quietMs` of quiet, from `since` (performance.now() ms): when the content settled. */
export function settledAt(muts: number[], since: number, quietMs = 1000, until = Infinity): number | null {
  const after = muts.filter((m) => m >= since && m <= until).sort((a, b) => a - b);
  if (!after.length) return null;
  let last = after[0]!;
  for (const m of after) {
    if (m - last > quietMs) break;
    last = m;
  }
  return last;
}

export const median = (xs: number[]): number => {
  const s = xs.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!s.length) return NaN;
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};
export const worst = (xs: number[]): number => Math.max(...xs.filter((x) => Number.isFinite(x)));
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const kb = (b: number) => Math.round(b / 1024);
