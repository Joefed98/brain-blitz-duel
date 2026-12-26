/**
 * Offline practice rounds in a browser (24 Dec 2026), for offline-practice-check: the production build on the local
 * PostgreSQL and REST stand-in (server-fn-harness.ts), behind a small proxy that cuts the network for real (Playwright's
 * own setOffline stops holding once the service worker restarts), and a phone whose clock runs fast while a round is on.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { connect, createServer, type Socket } from "node:net";

import type { Browser, BrowserContext, Page } from "playwright";

import { ANON_KEY, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb, type RestServer } from "./server-fn-harness";

export const CHROMIUM = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p) => p && existsSync(p));

const freePort = () =>
  new Promise<number>((done) => {
    const s = createServer();
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address() as { port: number };
      s.close(() => done(port));
    });
  });

/** One phone's own line to the site: cutting it drops every open connection and lets no new one through. */
export interface Line {
  origin: string;
  cut: (off: boolean) => void;
}

export interface Site {
  db: LocalDb;
  line: () => Promise<Line>;
  stop: () => void;
}

/** The built app (`out`) on the harness's database, behind the proxy. */
export async function startSite(out: string): Promise<Site> {
  const db = startLocalDb("offline-practice-");
  const rest: RestServer = await startRestServer(db.socketDir);
  const port = await freePort();
  const proc: ChildProcess = spawn("node", [`${out}/server/index.mjs`], {
    stdio: "ignore",
    env: { ...process.env, PORT: String(port), HOST: "127.0.0.1", NITRO_PORT: String(port), NITRO_HOST: "127.0.0.1", SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY, SUPABASE_URL: rest.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, PRACTICE_SEAL_KEY: "" },
  });
  const closers: (() => void)[] = [];
  const line = async (): Promise<Line> => {
    let off = false;
    const open = new Set<Socket>();
    const proxy = createServer((phoneSide) => {
      if (off) return void phoneSide.destroy();
      const siteSide = connect(port, "127.0.0.1");
      for (const [from, to] of [[phoneSide, siteSide], [siteSide, phoneSide]] as const) {
        open.add(from);
        from.pipe(to);
        from.on("error", () => to.destroy());
        from.on("close", () => {
          open.delete(from);
          to.destroy();
        });
      }
    });
    await new Promise<void>((done) => proxy.listen(0, "127.0.0.1", done));
    const cut = (v: boolean) => {
      off = v;
      if (v) for (const s of open) s.destroy();
    };
    closers.push(() => {
      cut(true);
      proxy.close();
    });
    return { origin: `http://127.0.0.1:${(proxy.address() as { port: number }).port}`, cut };
  };
  const stop = () => {
    for (const close of closers) close();
    proc.kill("SIGKILL");
    void rest.stop();
    db.stop();
  };
  for (let i = 0; i < 80; i++) {
    if (await fetch(`http://127.0.0.1:${port}/practice`).then((r) => r.ok, () => false)) return { db, line, stop };
    await Bun.sleep(400);
  }
  stop();
  throw new Error("the built server did not start");
}

/** Makes the page's own clocks run `__warp` times as fast (1 until a round is on). */
function warpClocks(): void {
  const w = window as unknown as { __warp: number; __setWarp: (n: number) => void };
  const realNow = performance.now.bind(performance);
  const realDate = Date.now.bind(Date);
  const t0 = realNow();
  const d0 = realDate();
  let rate = 1;
  let baseReal = t0;
  let baseFake = t0;
  const fake = (t: number) => baseFake + (t - baseReal) * rate;
  w.__warp = 1;
  w.__setWarp = (n) => {
    const t = realNow();
    baseFake = fake(t);
    baseReal = t;
    rate = n;
    w.__warp = n;
  };
  performance.now = () => fake(realNow());
  const RealDate = Date;
  const now = () => Math.floor(d0 + (fake(realNow()) - t0));
  const Warped = function (this: unknown, ...a: unknown[]) {
    if (!new.target) return new RealDate(now()).toString();
    return a.length ? new (RealDate as unknown as new (...x: unknown[]) => Date)(...a) : new RealDate(now());
  } as unknown as DateConstructor;
  Object.setPrototypeOf(Warped, RealDate);
  (Warped as { prototype: Date }).prototype = RealDate.prototype;
  Warped.now = now;
  window.Date = Warped;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf((t) => cb(fake(t)));
  const st = window.setTimeout.bind(window);
  const si = window.setInterval.bind(window);
  window.setTimeout = ((fn: TimerHandler, ms?: number, ...a: unknown[]) => st(fn, (ms ?? 0) / rate, ...a)) as typeof window.setTimeout;
  window.setInterval = ((fn: TimerHandler, ms?: number, ...a: unknown[]) => si(fn, (ms ?? 0) / rate, ...a)) as typeof window.setInterval;
}

let nextAddress = 0;

export interface Phone {
  ctx: BrowserContext;
  page: Page;
  errors: string[];
  origin: string;
  /** Takes this phone's network away, or gives it back (the browser's own switch and the line both). */
  offline: (off: boolean) => Promise<void>;
  /** Signs another player in on this phone and opens the page afresh. */
  signInAs: (id: string) => Promise<void>;
}

/** A phone at 390×844, signed in as its own guest, already practising (packs allowed), with fast clocks. */
export async function phone(browser: Browser, site: Site, userId: string, init: Record<string, string> = {}): Promise<Phone> {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, bypassCSP: true });
  await ctx.addInitScript(warpClocks);
  await ctx.addInitScript((extra) => {
    (window as unknown as { __DUELZ_ALLOW_PACKS__: boolean }).__DUELZ_ALLOW_PACKS__ = true;
    localStorage.setItem("duelz-offline-started:v1", "1");
    for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, v);
  }, init);
  site.db.psql(`INSERT INTO auth.users (id, is_anonymous) VALUES ('${userId}', true) ON CONFLICT DO NOTHING`);
  let player = userId;
  const session = () => {
    const now = Math.floor(Date.now() / 1000);
    return { access_token: userToken(player), token_type: "bearer", expires_in: 360000, expires_at: now + 360000, refresh_token: `r-${now}`, user: { id: player, aud: "authenticated", role: "authenticated", is_anonymous: true, app_metadata: {}, user_metadata: {} } };
  };
  await ctx.setExtraHTTPHeaders({ "cf-connecting-ip": `203.0.113.${(nextAddress += 1)}` });
  let down = false;
  await ctx.route("**/auth/v1/**", (route) => {
    // Sign-in needs the network too.
    if (down) return route.abort("internetdisconnected");
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(session()) });
  });
  await ctx.route(/supabase\.co\/(rest|realtime|storage)/, (route) => route.abort());
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
  const line = await site.line();
  const offline = async (off: boolean) => {
    down = off;
    line.cut(off);
    await ctx.setOffline(off);
  };
  const signInAs = async (id: string) => {
    site.db.psql(`INSERT INTO auth.users (id, is_anonymous) VALUES ('${id}', true) ON CONFLICT DO NOTHING`);
    player = id;
    await page.evaluate((next) => {
      for (const key of Object.keys(localStorage)) if (/^sb-.*-auth-token$/.test(key)) localStorage.setItem(key, next);
    }, JSON.stringify(session()));
    await page.reload({ waitUntil: "commit" });
  };
  return { ctx, page, errors, origin: line.origin, offline, signInAs };
}

/** Every record of a store in the phone's offline database. */
export function stored<T>(page: Page, store: "packs" | "runs"): Promise<T[]> {
  return page.evaluate(
    async (name) => {
      // Never the first to open it: that would make an empty database the app can't use.
      if (!(await indexedDB.databases()).some((d) => d.name === "joulz-offline")) return [];
      return new Promise<T[]>((done) => {
        const open = indexedDB.open("joulz-offline");
        open.onerror = () => done([]);
        open.onsuccess = () => {
          const d = open.result;
          if (!d.objectStoreNames.contains(name)) return done([]);
          const q = d.transaction(name).objectStore(name).getAll();
          q.onsuccess = () => done(q.result as T[]);
          q.onerror = () => done([]);
        };
      });
    },
    store,
  );
}

export async function until(test: () => Promise<boolean>, timeoutMs: number, stepMs = 300): Promise<boolean> {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (await test().catch(() => false)) return true;
    await Bun.sleep(stepMs);
  }
  return false;
}

export const setWarp = (page: Page, n: number) => page.evaluate((rate) => (window as unknown as { __setWarp: (n: number) => void }).__setWarp(rate), n);

/** Taps, drags and arrow keys all over the play area until `over` (or the time is up): a real, untidy run. */
export async function fumble(page: Page, over: () => Promise<boolean>, timeoutMs: number, seed = 7): Promise<boolean> {
  let s = seed;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"];
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (await over()) return true;
    const box = await page.locator("[data-game-stage], [data-arcade-play]").first().boundingBox().catch(() => null);
    if (box) {
      const at = () => [box.x + box.width * (0.08 + 0.84 * rnd()), box.y + box.height * (0.12 + 0.8 * rnd())] as const;
      const [x, y] = at();
      const pick = rnd();
      if (pick < 0.55) await page.mouse.click(x, y).catch(() => {});
      else if (pick < 0.85) {
        const [x2, y2] = at();
        await page.mouse.move(x, y).catch(() => {});
        await page.mouse.down().catch(() => {});
        await page.mouse.move(x2, y2, { steps: 4 }).catch(() => {});
        await page.mouse.up().catch(() => {});
      } else await page.keyboard.press(keys[Math.floor(rnd() * keys.length)]!, { delay: 30 }).catch(() => {});
    }
    await Bun.sleep(60);
  }
  return over();
}
