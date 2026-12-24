/**
 * Motion audit (Dec 2026), report only: the capture kit the motion-*.ts scripts share. Not a check.
 *
 *  - `open()`: headless Chromium at a size, pixel ratio, CPU slowdown, Reduce Motion and Battery saver, on the local
 *    production build (motion-env.ts, port 4494). The page is told it is not under automation (navigator.webdriver
 *    false), so the app runs its transitions and moments as a phone would (several are switched off under automation);
 *    the offline worker is refused, so no download runs behind a capture.
 *  - `Recorder`: from a mark (`mark()` just before a tap) to `stop()`: the screencast's frames with their times, and from
 *    an in-page frame logger, per frame: every tracked element's box and opacity, every animation and transition the
 *    browser runs (its computed duration, delay, easing, property and target), and layout shifts.
 *  - `filmstrip()`: six to ten frames side by side with the time under each and a title, as WebP.
 */
import { chromium, type Browser, type BrowserContext, type CDPSession, type Page } from "playwright";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

export const ORIGIN = process.env.MOTION_URL ?? "http://127.0.0.1:4494";
export const SHOTS = "screenshots/audit-dec-2026/motion";

export interface OpenOptions {
  w?: number;
  h?: number;
  dpr?: number;
  cpu?: number;
  reduced?: boolean;
  battery?: boolean;
  /** localStorage pairs set before the app's scripts run. */
  storage?: Record<string, string>;
  browser?: Browser;
}

const INIT = `(() => {
  try { Object.defineProperty(Navigator.prototype, "webdriver", { configurable: true, get: () => false }); } catch {}
  window.__ml = { on: false, frames: [], anims: new Map(), shifts: [], ids: new WeakMap(), next: 1, t0: 0 };
  const ml = window.__ml;
  const desc = (el) => {
    if (!el || !el.tagName) return String(el);
    let s = el.tagName.toLowerCase();
    if (el.id) s += "#" + el.id;
    const cls = (el.getAttribute("class") || "").split(/\\s+/).filter((c) => c && !c.includes(":") && !c.includes("[")).slice(0, 3);
    if (cls.length) s += "." + cls.join(".");
    for (const a of el.getAttributeNames()) if (a.startsWith("data-") && s.length < 140) s += "[" + a + (el.getAttribute(a) && el.getAttribute(a).length < 24 ? "=" + el.getAttribute(a) : "") + "]";
    const role = el.getAttribute("role"); if (role) s += "[role=" + role + "]";
    return s;
  };
  ml.desc = desc;
  const idOf = (el) => { let id = ml.ids.get(el); if (!id) { id = ml.next++; ml.ids.set(el, id); } return id; };
  const SEL = 'header, nav, main, h1, h2, h3, button, a[href], [role="tab"], [role="dialog"], img, svg, canvas, section, [data-shell-column], [data-app-page], [data-game-page], [data-practice-game], [data-reveal-screen], [data-reveal-score], [data-moment-enter] > *, .jz-sheet, .jz-panel, .jz-row, [data-toast], [data-sonner-toast]';
  const tick = () => {
    if (ml.on) {
      const t = performance.now() - ml.t0;
      const els = Array.from(document.querySelectorAll(SEL)).slice(0, 260);
      const boxes = [];
      for (const el of els) {
        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
        const cs = getComputedStyle(el);
        boxes.push([idOf(el), Math.round(r.left * 10) / 10, Math.round(r.top * 10) / 10, Math.round(r.width), Math.round(r.height), Number(cs.opacity)]);
      }
      ml.frames.push({ t, boxes, scroll: scrollY });
      for (const a of document.getAnimations()) {
        if (ml.anims.has(a)) continue;
        if (typeof a.startTime === "number" && a.startTime < ml.t0 - 20 && a.playState === "finished") { ml.anims.set(a, null); continue; }
        const eff = a.effect; const tm = eff && eff.getTiming ? eff.getTiming() : {};
        const target = eff && eff.target;
        let props = [];
        try { props = Array.from(new Set(eff.getKeyframes().flatMap((k) => Object.keys(k).filter((p) => !["offset", "easing", "composite", "computedOffset"].includes(p))))); } catch {}
        ml.anims.set(a, {
          at: Math.round(t), kind: a.constructor.name, name: a.animationName || a.transitionProperty || a.id || "",
          duration: tm.duration, delay: tm.delay, easing: (() => { try { if (a.animationName && target) { const cs = getComputedStyle(target, eff.pseudoElement || null); const names = cs.animationName.split(","); const i = Math.max(0, names.findIndex((n) => n.trim() === a.animationName)); const fns = cs.animationTimingFunction.split(/,(?![^(]*\\))/); return (fns[i] || fns[0] || "").trim(); } } catch {} return tm.easing; })(), iterations: tm.iterations, props,
          target: desc(target), pseudo: eff && eff.pseudoElement || "",
        });
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (ml.on) ml.shifts.push({ t: e.startTime - ml.t0, v: e.value, src: (e.sources || []).map((s) => desc(s.node)).slice(0, 3) }); }).observe({ type: "layout-shift", buffered: false }); } catch {}
  ml.describe = (id) => { for (const el of document.querySelectorAll("*")) if (ml.ids.get(el) === id) return desc(el); return "(gone)"; };
})();`;

export interface Opened {
  browser: Browser;
  context: BrowserContext;
  page: Page;
  cdp: CDPSession;
  close(): Promise<void>;
}

export async function open(o: OpenOptions = {}): Promise<Opened> {
  const browser = o.browser ?? (await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }));
  const context = await browser.newContext({
    viewport: { width: o.w ?? 390, height: o.h ?? 844 },
    deviceScaleFactor: o.dpr ?? 2,
    hasTouch: (o.w ?? 390) < 1000,
    isMobile: (o.w ?? 390) < 1000,
    reducedMotion: o.reduced ? "reduce" : "no-preference",
    serviceWorkers: "block",
  });
  await context.addInitScript(INIT);
  const storage = {
    "duelz-terms:v1": JSON.stringify({ agreedAt: "2026-12-01T10:00:00.000Z", version: 1 }),
    duelz_onboarding_seen: "1",
    "duelz-first-open:v1": "1",
    ...(o.battery ? { "duelz-battery-saver:v1": "1" } : {}),
    ...(o.storage ?? {}),
  };
  await context.addInitScript((s: Record<string, string>) => {
    try {
      for (const [k, v] of Object.entries(s)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
    } catch {}
  }, storage);
  await context.route("**/sw.js*", (r) => r.abort());
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  if (o.cpu && o.cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: o.cpu });
  return {
    browser,
    context,
    page,
    cdp,
    close: async () => {
      await context.close();
      if (!o.browser) await browser.close();
    },
  };
}

export interface Frame {
  /** ms from the mark. */
  t: number;
  data: Buffer;
}

export interface Anim {
  at: number;
  kind: string;
  name: string;
  duration: number | string;
  delay: number;
  easing: string;
  iterations: number;
  props: string[];
  target: string;
  pseudo: string;
}

export interface Capture {
  frames: Frame[];
  anims: Anim[];
  shifts: { t: number; v: number; src: string[] }[];
  /** Largest move of one element between two logged frames. */
  jump: { px: number; t: number; el: string };
  /** Frames logged in-page (rAF), with their times. */
  rafTimes: number[];
  /** Frames where the logged elements' summed opacity dipped below both neighbours by more than a third: a flash. */
  dips: { t: number; drop: number }[];
  /** Time of the last logged frame where any tracked element still moved or changed opacity. */
  settledAt: number;
  scroll: { before: number; after: number };
}

export class Recorder {
  private frames: Frame[] = [];
  private markEpoch = 0;
  private handler?: (p: { data: string; metadata: { timestamp?: number }; sessionId: number }) => void;
  constructor(private o: Opened) {}

  async start(): Promise<void> {
    this.frames = [];
    const cdp = this.o.cdp;
    await cdp.send("Page.stopScreencast").catch(() => {});
    this.handler = (p) => {
      const ts = (p.metadata.timestamp ?? Date.now() / 1000) * 1000;
      this.frames.push({ t: ts, data: Buffer.from(p.data, "base64") });
      cdp.send("Page.screencastFrameAck", { sessionId: p.sessionId }).catch(() => {});
    };
    cdp.on("Page.screencastFrame", this.handler);
    const vp = this.o.page.viewportSize()!;
    await cdp.send("Page.startScreencast", { format: "jpeg", quality: 80, maxWidth: vp.width * 2, maxHeight: vp.height * 2, everyNthFrame: 1 });
    await this.o.page.waitForTimeout(150);
  }

  /** Call just before the tap: time zero. */
  async mark(): Promise<void> {
    this.markEpoch = await this.o.page.evaluate(() => {
      const ml = (window as any).__ml;
      ml.frames = [];
      ml.anims = new Map();
      ml.shifts = [];
      ml.t0 = performance.now();
      ml.on = true;
      ml.scroll0 = scrollY;
      return performance.timeOrigin + ml.t0;
    });
  }

  async stop(): Promise<Capture> {
    const cdp = this.o.cdp;
    await cdp.send("Page.stopScreencast").catch(() => {});
    if (this.handler) cdp.off("Page.screencastFrame", this.handler);
    const page = this.o.page;
    const raw = await page.evaluate(() => {
      const ml = (window as any).__ml;
      ml.on = false;
      return { frames: ml.frames, anims: Array.from(ml.anims.values()).filter(Boolean), shifts: ml.shifts, scroll0: ml.scroll0, scroll1: scrollY };
    });
    // Largest per-element move between consecutive logged frames, and opacity dips.
    let jump = { px: 0, t: 0, id: 0 };
    const dips: { t: number; drop: number }[] = [];
    let settledAt = 0;
    const sums: number[] = [];
    for (let i = 0; i < raw.frames.length; i++) {
      const f = raw.frames[i];
      sums.push(f.boxes.reduce((s: number, b: number[]) => s + b[5], 0));
      if (i === 0) continue;
      const prev = new Map<number, number[]>(raw.frames[i - 1].boxes.map((b: number[]) => [b[0], b]));
      for (const b of f.boxes) {
        const p = prev.get(b[0]);
        if (!p) continue;
        const d = Math.max(Math.abs(b[1] - p[1]), Math.abs(b[2] - p[2]), Math.abs(b[3] - p[3]), Math.abs(b[4] - p[4]));
        const scrollD = Math.abs(f.scroll - raw.frames[i - 1].scroll);
        const moved = Math.max(0, d - scrollD);
        if (moved > 0.5 || Math.abs(b[5] - p[5]) > 0.01) settledAt = f.t;
        if (moved > jump.px) jump = { px: moved, t: f.t, id: b[0] };
      }
    }
    for (let i = 1; i < sums.length - 1; i++) {
      const lo = Math.min(sums[i - 1], sums[i + 1]);
      if (lo > 0 && sums[i] < lo * 0.67) dips.push({ t: raw.frames[i].t, drop: 1 - sums[i] / lo });
    }
    const el = jump.id ? await page.evaluate((id) => (window as any).__ml.describe(id), jump.id) : "";
    return {
      frames: this.frames.map((f) => ({ t: f.t - this.markEpoch, data: f.data })).filter((f) => f.t > -400),
      anims: raw.anims as Anim[],
      shifts: raw.shifts,
      jump: { px: Math.round(jump.px * 10) / 10, t: Math.round(jump.t), el },
      rafTimes: raw.frames.map((f: { t: number }) => Math.round(f.t)),
      dips,
      settledAt: Math.round(settledAt),
      scroll: { before: raw.scroll0, after: raw.scroll1 },
    };
  }
}

/** The frame on show at time t (the last one at or before t). */
export function frameAt(frames: Frame[], t: number): Frame | undefined {
  let best: Frame | undefined;
  for (const f of frames) if (f.t <= t) best = f;
  return best ?? frames[0];
}

/** Six to ten frames side by side, the time under each, a title above. */
export async function filmstrip(path: string, title: string, frames: Frame[], times: number[], opts: { width?: number; note?: string } = {}): Promise<void> {
  const picks = times.map((t) => ({ t, f: frameAt(frames, t) })).filter((p) => p.f);
  if (!picks.length) return;
  const first = await loadImage(picks[0].f!.data);
  const cw = opts.width ?? 180;
  const ch = Math.round((first.height / first.width) * cw);
  const pad = 8;
  const W = picks.length * (cw + pad) + pad;
  const H = ch + 84;
  const c = createCanvas(W, H);
  const g = c.getContext("2d");
  g.fillStyle = "#111";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#fff";
  g.font = "bold 16px sans-serif";
  g.fillText(title, pad, 22);
  if (opts.note) {
    g.font = "12px sans-serif";
    g.fillStyle = "#bbb";
    g.fillText(opts.note, pad, 40);
  }
  for (let i = 0; i < picks.length; i++) {
    const img = await loadImage(picks[i].f!.data);
    const x = pad + i * (cw + pad);
    g.drawImage(img, x, 50, cw, ch);
    g.fillStyle = "#fff";
    g.font = "bold 13px sans-serif";
    const label = `${Math.round(picks[i].t)} ms`;
    g.fillText(label, x + 2, 50 + ch + 22);
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, await c.encode("webp", 72));
}

/** A short summary of a capture's animations: distinct (target-ish, name, duration, easing). */
export function animSummary(anims: Anim[]): string[] {
  const seen = new Map<string, number>();
  for (const a of anims) {
    const key = `${a.kind} ${a.name || a.props.join("+")} ${a.duration}ms+${a.delay}ms ${a.easing} ×${a.iterations} on ${a.target.slice(0, 90)}${a.pseudo}`;
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  return Array.from(seen.entries()).map(([k, n]) => (n > 1 ? `${k} (×${n})` : k));
}

/** Mean luminance of a frame (for spotting blank or flashing frames). */
export async function luminance(f: Frame): Promise<number> {
  const img = await loadImage(f.data);
  const c = createCanvas(32, 64);
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0, 32, 64);
  const d = g.getImageData(0, 0, 32, 64).data;
  let s = 0;
  for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
  return s / (d.length / 4);
}

export async function settle(page: Page, ms = 1500): Promise<void> {
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(ms);
}

export function writeJson(path: string, data: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data, null, 1));
}

/** A small greyscale thumbnail of a frame, for comparing frames. */
async function thumb(f: Frame): Promise<Uint8ClampedArray> {
  const img = await loadImage(f.data);
  const c = createCanvas(48, 104);
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0, 48, 104);
  const d = g.getImageData(0, 0, 48, 104).data;
  const out = new Uint8ClampedArray(d.length / 4);
  for (let i = 0; i < out.length; i++) out[i] = 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2];
  return out;
}
const diff = (a: Uint8ClampedArray, b: Uint8ClampedArray) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
  return s / a.length;
};

export interface PixelTimeline {
  /** First frame after the mark that differs from the last frame before it. */
  firstChange: number | null;
  /** Last frame that differs from the one before it (the motion's end, as drawn). */
  lastChange: number | null;
  /** Frames between first and last change. */
  frames: number;
  /** Frames much darker or brighter than both neighbours (a flash or blank). */
  flashes: { t: number; lum: number; around: number }[];
  /** The largest gap between two drawn frames while it moved. */
  worstGap: number;
}

export async function pixelTimeline(frames: Frame[], threshold = 1.2): Promise<PixelTimeline> {
  const before = frames.filter((f) => f.t <= 0);
  const after = frames.filter((f) => f.t > 0);
  if (!after.length) return { firstChange: null, lastChange: null, frames: 0, flashes: [], worstGap: 0 };
  let prev = await thumb(before.length ? before[before.length - 1] : after[0]);
  const ref = prev;
  let firstChange: number | null = null;
  let lastChange: number | null = null;
  let n = 0;
  let worstGap = 0;
  let lastT = before.length ? before[before.length - 1].t : 0;
  const lums: { t: number; lum: number }[] = [];
  for (const f of after) {
    const th = await thumb(f);
    const lum = th.reduce((s, v) => s + v, 0) / th.length;
    lums.push({ t: f.t, lum });
    if (firstChange === null && diff(th, ref) > threshold) firstChange = f.t;
    if (diff(th, prev) > threshold * 0.5) {
      lastChange = f.t;
      if (firstChange !== null) {
        n++;
        worstGap = Math.max(worstGap, f.t - lastT);
      }
    }
    lastT = f.t;
    prev = th;
  }
  const flashes: PixelTimeline["flashes"] = [];
  for (let i = 1; i < lums.length - 1; i++) {
    const around = (lums[i - 1].lum + lums[i + 1].lum) / 2;
    if (Math.abs(lums[i].lum - around) > 12 && Math.abs(lums[i - 1].lum - lums[i + 1].lum) < 8) flashes.push({ t: Math.round(lums[i].t), lum: Math.round(lums[i].lum), around: Math.round(around) });
  }
  return { firstChange: firstChange && Math.round(firstChange), lastChange: lastChange && Math.round(lastChange), frames: n, flashes, worstGap: Math.round(worstGap) };
}
