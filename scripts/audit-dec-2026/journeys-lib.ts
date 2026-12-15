/**
 * Journeys and bugs audit (Dec 2026), report only: shared browser helpers for the journeys-*.ts scripts.
 * Runs against the environment journeys-env.ts starts (http://127.0.0.1:4494: a production build of main on the
 * server-fn harness's local PostgreSQL). Nothing here talks to joulz.uk. Not a check.
 */
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";

export const ORIGIN = process.env.J_ORIGIN ?? "http://127.0.0.1:4494";
export const SHOTS = "screenshots/audit-dec-2026/journeys-and-bugs";
export const RAW = process.env.J_RAW ?? "/tmp/claude-0/s/324785093332/scratchpad/journeys";
mkdirSync(SHOTS, { recursive: true });
mkdirSync(RAW, { recursive: true });

export interface Device { w: number; h: number; dpr: number; mobile: boolean; name: string }
export const PHONE: Device = { w: 390, h: 844, dpr: 2, mobile: true, name: "390" };
export const SMALL: Device = { w: 375, h: 667, dpr: 2, mobile: true, name: "375" };
export const DESKTOP: Device = { w: 1440, h: 900, dpr: 1, mobile: false, name: "1440" };

let browser: Browser | null = null;
export async function getBrowser(): Promise<Browser> {
  browser ??= await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
  return browser;
}
export async function closeBrowser(): Promise<void> {
  await browser?.close();
  browser = null;
}

const FAKE_TURNSTILE = `window.turnstile={render:function(el,o){var id='t'+Math.random();setTimeout(function(){o.callback('XXXX.DUMMY.TOKEN.XXXX')},500);return id},remove:function(){},reset:function(){}};`;

export interface Note { kind: "console" | "pageerror" | "requestfailed" | "http"; text: string; url: string }

export interface J {
  ctx: BrowserContext;
  page: Page;
  notes: Note[];
  dev: Device;
  shot: (name: string, opts?: { full?: boolean; keep?: boolean }) => Promise<string>;
  audit: (label: string) => Promise<ScreenAudit>;
  go: (path: string) => Promise<void>;
  tap: (text: string | RegExp, opts?: { exact?: boolean; timeout?: number }) => Promise<boolean>;
  wait: (ms: number) => Promise<void>;
  visible: () => Promise<string>;
}

export interface ScreenAudit {
  label: string;
  url: string;
  ellipsis: string[];
  clipped: string[];
  buttons: string[];
  headings: string[];
  notes: Note[];
}

export async function open(dev: Device = PHONE, opts: { storageState?: string; init?: string; serviceWorkers?: "allow" | "block"; standalone?: boolean } = {}): Promise<J> {
  const b = await getBrowser();
  const ctx = await b.newContext({
    viewport: { width: dev.w, height: dev.h },
    deviceScaleFactor: dev.dpr,
    isMobile: dev.mobile,
    hasTouch: dev.mobile,
    storageState: opts.storageState,
    serviceWorkers: opts.serviceWorkers ?? "allow",
    locale: "en-GB",
    timezoneId: "Europe/London",
    userAgent: dev.mobile
      ? "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1"
      : undefined,
  });
  await ctx.route(/challenges\.cloudflare\.com/, (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: FAKE_TURNSTILE }));
  await ctx.route(/fonts\.googleapis\.com|fonts\.gstatic\.com|sentry|tally\.so/, (r) => r.fulfill({ status: 200, contentType: "text/css", body: "" }));
  if (opts.init) await ctx.addInitScript(opts.init);
  const page = await ctx.newPage();
  const notes: Note[] = [];
  const watch = (p: Page) => {
    p.on("console", (m) => {
      if (m.type() === "error" || m.type() === "warning") notes.push({ kind: "console", text: `${m.type()}: ${m.text().slice(0, 300)}`, url: p.url() });
    });
    p.on("pageerror", (e) => notes.push({ kind: "pageerror", text: String(e).slice(0, 300), url: p.url() }));
    p.on("requestfailed", (r) => {
      const u = r.url();
      if (/fonts\.g|sentry|tally/.test(u)) return;
      notes.push({ kind: "requestfailed", text: `${r.failure()?.errorText ?? "?"} ${u.slice(0, 160)}`, url: p.url() });
    });
    p.on("response", (r) => {
      if (r.status() >= 400) notes.push({ kind: "http", text: `${r.status()} ${r.request().method()} ${r.url().slice(0, 160)}`, url: p.url() });
    });
  };
  watch(page);
  ctx.on("page", watch);
  let seen = 0;
  const j: J = {
    ctx,
    page,
    notes,
    dev,
    async shot(name, o = {}) {
      const png = await page.screenshot({ fullPage: o.full ?? false });
      writeFileSync(`${RAW}/${name}.png`, png);
      if (o.keep === false) return `${RAW}/${name}.png`;
      const img = await loadImage(png);
      // Keep files small: halve the pixel ratio for the committed copy.
      const scale = dev.dpr > 1 ? 1 / dev.dpr * 1.25 : 1;
      const c = createCanvas(Math.round(img.width * scale), Math.round(img.height * scale));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      const out = `${SHOTS}/${name}.webp`;
      writeFileSync(out, await c.encode("webp", 62));
      return out;
    },
    async audit(label) {
      const data = await page.evaluate(() => {
        const vis = (el: Element) => {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0.05;
        };
        const ellipsis: string[] = [];
        const clipped: string[] = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const t = n.textContent ?? "";
          const el = n.parentElement;
          if (!el || !vis(el) || el.closest("script,style,[aria-hidden=true]")) continue;
          if (/…|\.\.\.$/.test(t.trim()) && t.trim().length > 1) ellipsis.push(t.trim().slice(0, 80));
        }
        for (const el of Array.from(document.querySelectorAll("body *"))) {
          if (!vis(el) || el.children.length > 0) continue;
          const s = getComputedStyle(el);
          const txt = (el.textContent ?? "").trim();
          if (!txt) continue;
          if (s.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1) clipped.push(`ellipsis-cut: ${txt.slice(0, 60)}`);
          else if ((s.overflow === "hidden" || s.overflowX === "hidden") && el.scrollWidth > el.clientWidth + 2) clipped.push(`hidden-cut: ${txt.slice(0, 60)}`);
        }
        const buttons = Array.from(document.querySelectorAll("button, a[href], [role=button], [role=tab]"))
          .filter(vis)
          .map((b) => ((b.getAttribute("aria-label") || (b.textContent ?? "").trim()).replace(/\s+/g, " ").slice(0, 50) + (b.tagName === "A" ? ` →${b.getAttribute("href")}` : "")))
          .filter((x) => x.length > 0);
        const headings = Array.from(document.querySelectorAll("h1,h2,h3")).filter(vis).map((h) => (h.textContent ?? "").trim().slice(0, 70));
        return { ellipsis: [...new Set(ellipsis)], clipped: [...new Set(clipped)].slice(0, 20), buttons: [...new Set(buttons)].slice(0, 60), headings };
      });
      const fresh = notes.slice(seen);
      seen = notes.length;
      return { label, url: page.url().replace(ORIGIN, ""), ...data, notes: fresh };
    },
    async go(path) {
      await page.goto(`${ORIGIN}${path}`, { waitUntil: "domcontentloaded", timeout: 45_000 }).catch((e) => notes.push({ kind: "pageerror", text: `goto: ${String(e).slice(0, 200)}`, url: path }));
      await page.waitForLoadState("networkidle", { timeout: 12_000 }).catch(() => {});
      await page.waitForTimeout(800);
    },
    async tap(text, o = {}) {
      const loc = typeof text === "string"
        ? page.getByRole("button", { name: text, exact: o.exact ?? false }).or(page.getByRole("link", { name: text, exact: o.exact ?? false })).first()
        : page.getByRole("button", { name: text }).or(page.getByRole("link", { name: text })).first();
      try {
        await loc.waitFor({ state: "visible", timeout: o.timeout ?? 8_000 });
        await loc.click({ timeout: 5_000 });
        await page.waitForTimeout(900);
        return true;
      } catch {
        return false;
      }
    },
    wait: (ms) => page.waitForTimeout(ms),
    visible: () => page.evaluate(() => document.body.innerText.replace(/\n{2,}/g, "\n").slice(0, 2500)),
  };
  return j;
}

export function writeJson(name: string, data: unknown): void {
  writeFileSync(`${RAW}/${name}.json`, JSON.stringify(data, null, 2));
}
