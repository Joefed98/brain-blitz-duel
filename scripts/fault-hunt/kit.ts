/**
 * The fault hunt's players (docs/fault-hunt-jan2/README.md): phones in real browsers on the local stage
 * (scripts/room-playthrough/stage.ts), each on a slowed processor and network, with watch.ts looking over their shoulder.
 * A tool, not a check. They say they are ordinary browsers: under automation the app skips its opening, its page motion and
 * the first-time welcome, which is how faults there went unseen.
 */
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Browser, type BrowserContext, type Locator, type Page } from "playwright";

import { watcher } from "./watch";

type Any = Record<string, any>;
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const STAGE = process.env["FH_STAGE"] ?? "/tmp/room-playthrough.json";
export const stage = JSON.parse(readFileSync(STAGE, "utf8")) as { origin: string; gateUrl: string; restUrl: string; socketDir: string };

/** Slow: a cheap phone on a poor signal. Plain: a cheap phone on wifi. Full: nothing slowed. */
export const PACE = {
  slow: { cpu: 4, latency: 200, down: 200_000, up: 80_000 },
  plain: { cpu: 3, latency: 60, down: 1_250_000, up: 400_000 },
  full: { cpu: 1, latency: 0, down: -1, up: -1 },
} as const;
export type Pace = keyof typeof PACE;

export interface PhoneOptions {
  size?: [number, number];
  pace?: Pace;
  /** A player who has been here before: terms agreed, onboarding and the first game behind them. */
  known?: boolean;
  reduced?: boolean;
  /** Anything to put in localStorage before the app starts. */
  storage?: Record<string, string>;
  desktop?: boolean;
  context?: BrowserContext;
  scale?: number;
}

export class Hunt {
  readonly t0 = Date.now();
  readonly faults: Any[] = [];
  readonly log: string;
  shotNo = 0;
  private browser!: Browser;
  constructor(readonly name: string, readonly out: string) {
    mkdirSync(out, { recursive: true });
    this.log = join(out, "log.jsonl");
    writeFileSync(this.log, "");
  }
  at = () => +((Date.now() - this.t0) / 1000).toFixed(1);
  write(line: Any) {
    appendFileSync(this.log, `${JSON.stringify({ at: this.at(), ...line })}\n`);
  }
  say(text: string) {
    this.write({ say: text });
    console.log(`[${this.name} ${this.at()}s] ${text}`);
  }
  fault(who: string, kind: string, what: string, extra: Any = {}) {
    const same = this.faults.find((f) => f.kind === kind && f.what === what);
    if (same) return void same.times++;
    this.faults.push({ at: this.at(), who, kind, what, times: 1, ...extra });
    this.write({ fault: kind, who, what, ...extra });
    console.log(`[${this.name} ${this.at()}s] ** ${who} ${kind}: ${what.slice(0, 220)}`);
  }
  async open(): Promise<void> {
    this.browser = await chromium.launch({ executablePath: process.env["CHROMIUM"] ?? "/opt/pw-browsers/chromium", args: ["--disable-blink-features=AutomationControlled", "--autoplay-policy=document-user-activation-required"] });
  }
  async phone(who: string, o: PhoneOptions = {}): Promise<Phone> {
    const context =
      o.context ??
      (await this.browser.newContext({
        viewport: { width: o.size?.[0] ?? 390, height: o.size?.[1] ?? 844 },
        hasTouch: !o.desktop,
        isMobile: !o.desktop,
        deviceScaleFactor: o.scale ?? 1,
        reducedMotion: o.reduced ? "reduce" : "no-preference",
        userAgent: o.desktop ? undefined : "Mozilla/5.0 (Linux; Android 14; Pixel 7a) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36",
      }));
    if (!o.context) {
      // Nothing leaves this machine (Turnstile would ask Cloudflare for real): the app takes a refusal and goes on.
      await context.route((u) => !["127.0.0.1", "localhost"].includes(u.hostname) && u.protocol.startsWith("http"), (r) => r.abort("blockedbyclient"));
      await context.addInitScript(() => Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false }));
      const storage: Record<string, string> = { ...(o.known === false ? {} : { "duelz-terms:v1": JSON.stringify({ version: 1, agreedAt: "2026-10-20T12:00:00.000Z" }), "duelz-onboarding:v1": "1", duelz_onboarding_seen: "1", "duelz-first-game:v1": "1" }), ...o.storage };
      await context.addInitScript((s) => { try { if (!sessionStorage.getItem("__fh")) for (const [k, v] of Object.entries(s)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v as string); sessionStorage.setItem("__fh", "1"); } catch { /* none */ } }, storage);
      await context.addInitScript(watcher);
    }
    const page = await context.newPage();
    const phone = new Phone(this, who, page, context, o.pace ?? "plain");
    await phone.ready();
    return phone;
  }
  async close(): Promise<Any[]> {
    writeFileSync(join(this.out, "faults.json"), JSON.stringify(this.faults, null, 1));
    await this.browser.close().catch(() => undefined);
    return this.faults;
  }
}

/** What the browser says that no player would feel, or that only this stage causes. */
const NOISE = /client\/server desync|repaired input log|challenges\.cloudflare|ERR_BLOCKED_BY_CLIENT|GL Driver Message|GPU stall|ReadPixels|WebGL.*(deprecat|software)|AudioContext was not allowed|Download the React DevTools|apple-mobile-web-app-capable/i;

export class Phone {
  private queue: Promise<unknown> = Promise.resolve();
  private expectOffline = false;
  requests: Any[] = [];
  constructor(readonly hunt: Hunt, readonly who: string, readonly page: Page, readonly context: BrowserContext, readonly pace: Pace) {}
  async ready() {
    const { page, hunt, who } = this;
    page.on("pageerror", (e) => void this.found("page error", `${e.name}: ${e.message}`.slice(0, 400), { stack: (e.stack ?? "").split("\n").slice(0, 6).join(" | ").slice(0, 900) }));
    page.on("console", (m) => { if ((m.type() === "error" || m.type() === "warning") && !NOISE.test(m.text())) void this.found(`console ${m.type()}`, m.text().slice(0, 400)); });
    page.on("crash", () => hunt.fault(who, "page crashed", page.url()));
    page.on("requestfailed", (r) => {
      const why = r.failure()?.errorText ?? "";
      if (/ERR_ABORTED|BLOCKED_BY_CLIENT/.test(why) || this.expectOffline) return;
      void this.found("request failed", `${r.method()} ${plain(r.url())} ${why}`);
    });
    page.on("response", (r) => {
      if (r.status() < 400 || this.expectOffline) return;
      void r.text().catch(() => "").then((body) => this.found(`answer ${r.status()}`, `${r.request().method()} ${plain(r.url())}`, { body: body.slice(0, 300) }));
    });
    page.on("requestfinished", (r) => { const t = r.timing(); if (/_serverFn|rest\/v1|auth\/v1/.test(r.url())) this.requests.push({ at: hunt.at(), url: plain(r.url()), ms: Math.round(t.responseEnd) }); });
    page.on("dialog", (d) => { hunt.write({ who, dialog: d.message(), type: d.type() }); void d.accept().catch(() => undefined); });
    await page.exposeFunction("__fhFault", (line: string) => { const f = JSON.parse(line) as Any; void this.found(f["kind"], f["what"], f); }).catch(() => undefined);
    await this.slow(this.pace);
  }
  async slow(pace: Pace) {
    const p = PACE[pace];
    const cdp = await this.context.newCDPSession(this.page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: p.cpu });
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: p.latency, downloadThroughput: p.down, uploadThroughput: p.up });
  }
  private async found(kind: string, what: string, extra: Any = {}) {
    const fresh = !this.hunt.faults.some((f) => f.kind === kind && f.what === what);
    const shot = fresh && !/^(console|answer|request|sound)/.test(kind) ? await this.shot(`fault-${kind}`) : undefined;
    this.hunt.fault(this.who, kind, what, { ...extra, on: plain(this.page.url()), shot });
  }
  shot(label: string): Promise<string | undefined> {
    const name = `${String(++this.hunt.shotNo).padStart(3, "0")}-${this.who}-${label.replace(/[^a-z0-9]+/gi, "-").slice(0, 50)}.jpg`;
    const take = this.queue.then(() => this.page.screenshot({ path: join(this.hunt.out, name), type: "jpeg", quality: 70, timeout: 10_000 }).then(() => (this.hunt.write({ who: this.who, shot: name }), name), () => undefined));
    this.queue = take;
    return take;
  }
  /** Pictures at the given moments after now (ms), for anything that moves. */
  async strip(label: string, times: number[]) {
    const from = Date.now();
    for (const t of times) { await sleep(Math.max(0, t - (Date.now() - from))); await this.shot(`${label}-${t}`); }
  }
  async go(path: string, until?: string, ms = 30_000): Promise<number> {
    const from = Date.now();
    await this.page.goto(path.startsWith("http") ? path : `${stage.origin}${path}`, { waitUntil: "commit", timeout: 60_000 });
    if (until) await this.see(until, ms);
    this.hunt.write({ who: this.who, open: path, ms: Date.now() - from });
    return Date.now() - from;
  }
  /** Waits for something a player can see; a wait that runs out is a stuck screen. */
  async see(what: string | Locator, ms = 15_000, label?: string): Promise<boolean> {
    const loc = typeof what === "string" ? this.page.locator(what) : what;
    const from = Date.now();
    const ok = await loc.filter({ visible: true }).first().waitFor({ state: "visible", timeout: ms }).then(() => true, () => false);
    if (!ok) {
      const text = await this.text();
      const shot = await this.shot(`stuck-${label ?? what}`);
      this.hunt.fault(this.who, "never came", `${label ?? what} (waited ${Math.round(ms / 1000)} s)`, { text: text.slice(0, 300), shot, on: plain(this.page.url()) });
    } else if (Date.now() - from > 4000) this.hunt.write({ who: this.who, slow: `${label ?? what}`, ms: Date.now() - from });
    return ok;
  }
  button(name: RegExp | string): Locator {
    return this.page.getByRole("button", { name }).or(this.page.getByRole("link", { name })).filter({ visible: true }).first();
  }
  /** A finger on something. Says so if nothing on the page changes within a second and a half. */
  async tap(what: RegExp | string | Locator, o: { ms?: number; quiet?: boolean; label?: string; may?: boolean } = {}): Promise<boolean> {
    const loc = typeof what === "string" && /[[.#>]/.test(what) ? this.page.locator(what).filter({ visible: true }).first() : typeof what === "string" || what instanceof RegExp ? this.button(what) : what.filter({ visible: true }).first();
    const label = o.label ?? String(what).slice(0, 80);
    const there = await loc.waitFor({ state: "visible", timeout: o.ms ?? 8000 }).then(() => true, () => false);
    if (!there) {
      if (!o.may) this.hunt.fault(this.who, "never came", `button ${label}`, { text: (await this.text()).slice(0, 300), shot: await this.shot(`no-${label}`), on: plain(this.page.url()) });
      return false;
    }
    await this.page.evaluate(() => {
      const w = window as any;
      w.__fhMoved = 0;
      const t = performance.now();
      w.__fhObs?.disconnect();
      w.__fhObs = new MutationObserver(() => (w.__fhMoved ||= performance.now() - t));
      w.__fhObs.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
    }).catch(() => undefined);
    const url = this.page.url();
    const from = Date.now();
    const ok = await (this.pageIsTouch() ? loc.tap({ timeout: o.ms ?? 8000 }) : loc.click({ timeout: o.ms ?? 8000 })).then(() => true, async (e) => {
      if (!o.may) this.hunt.fault(this.who, "could not tap", `${label}: ${String(e).split("\n").slice(0, 2).join(" ").slice(0, 200)}`, { shot: await this.shot(`cant-tap-${label}`), on: plain(this.page.url()) });
      return false;
    });
    if (!ok) return false;
    this.hunt.write({ who: this.who, tap: label, ms: Date.now() - from });
    if (!o.quiet) {
      await sleep(1500);
      const moved = await this.page.evaluate(() => (window as any).__fhMoved as number).catch(() => 1);
      if (!moved && this.page.url() === url) this.hunt.fault(this.who, "tap did nothing", label, { shot: await this.shot(`nothing-${label}`), on: plain(url) });
    }
    return true;
  }
  private pageIsTouch = () => (this.page.viewportSize()?.width ?? 0) < 1000;
  text = () => this.page.evaluate(() => (document.body?.innerText ?? "").replace(/\s+/g, " ").trim()).catch(() => "");
  async offline(on: boolean) { this.expectOffline = on || this.expectOffline; await this.context.setOffline(on); if (!on) setTimeout(() => (this.expectOffline = false), 4000); }
  /** The phone goes in a pocket: the page is told it is hidden, as the browser tells it. */
  hide = (on: boolean) => this.page.evaluate((h) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (h ? "hidden" : "visible") });
    Object.defineProperty(document, "hidden", { configurable: true, get: () => h });
    document.dispatchEvent(new Event("visibilitychange"));
    if (h) window.dispatchEvent(new Event("blur")); else window.dispatchEvent(new Event("focus"));
  }, on).catch(() => undefined);
  sounds = () => this.page.evaluate(() => (window as any).__fhSounds ?? []).catch(() => []) as Promise<Any[]>;
  screens = () => this.page.evaluate(() => (window as any).__fhScreens ?? []).catch(() => []) as Promise<Any[]>;
  async dump(label = "end") { this.hunt.write({ who: this.who, dump: label, sounds: await this.sounds(), screens: await this.screens() }); }
}

export function plain(url: string): string {
  try {
    const u = new URL(url);
    if (u.pathname.startsWith("/_serverFn/")) {
      const id = decodeURIComponent(u.pathname.split("/_serverFn/")[1] ?? "");
      try { const t = Buffer.from(id, "base64").toString("utf8"); const m = /"export":"([^"]+?)(_createServerFn_handler)?"/.exec(t); return `serverFn ${m?.[1] ?? id.slice(0, 16)}`; } catch { return `serverFn ${id.slice(0, 16)}`; }
    }
    return `${u.pathname}${u.search.slice(0, 120)}`;
  } catch { return url.slice(0, 120); }
}

/** The stage's database, read and written straight (only ever the throwaway one). */
let sql_: any;
export async function db(): Promise<any> {
  sql_ ??= (await import("postgres")).default({ path: join(stage.socketDir, ".s.PGSQL.5432"), user: "postgres", database: "postgres", max: 3, onnotice: () => {} });
  return sql_;
}

/* ------------------------------------------------------------------ people */
import { accountToken } from "../server-fn-harness";

/** A phone that has been here before, as a guest. */
export const guest = (h: Hunt, who: string, o: PhoneOptions = {}) => h.phone(who, o);

let made = Date.now() % 1_000_000;
/** A phone signed in to a made account, on the shop's tester list (Ranked, tournaments, the shop and the pass are testers' today). */
export async function account(h: Hunt, who: string, o: PhoneOptions & { coins?: number; name?: string } = {}): Promise<{ phone: Phone; id: string; name: string }> {
  const sql = await db();
  const id = crypto.randomUUID();
  const name = o.name ?? `${who.slice(0, 9).replace(/\W/g, "")}_${++made}`;
  await sql`INSERT INTO auth.users (id, is_anonymous, email, last_sign_in_at) VALUES (${id}, false, ${`${name}@example.com`}, now())`;
  await sql`INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth) VALUES (${id}, ${name}, ${name.toLowerCase()}, ${made % 32}, '1990-01-01')`;
  await sql`SELECT shop.add_tester(${name}, 'fault hunt')`;
  if (o.coins) await sql`SELECT economy.grant_coins(${name}, ${o.coins}, 'fault hunt')`;
  const session = crypto.randomUUID();
  const now = Math.floor(Date.now() / 1000);
  const stored = { access_token: accountToken(id, session), token_type: "bearer", expires_in: 360000, expires_at: now + 360000, refresh_token: `refresh-${session}`, user: { id, aud: "authenticated", role: "authenticated", email: `${name}@example.com`, is_anonymous: false, app_metadata: { provider: "email" }, user_metadata: {}, created_at: new Date().toISOString() } };
  const phone = await h.phone(who, { ...o, storage: {
    "sb-127-auth-token": JSON.stringify(stored),
    // A signed-in phone remembers its own card (ACCOUNT_CACHE_KEY, accountApi.ts).
    "duelz-account:v1": JSON.stringify({ username: name, colour: made % 32, playerNumber: 1, founding: true }),
    ...o.storage,
  } });
  return { phone, id, name };
}
