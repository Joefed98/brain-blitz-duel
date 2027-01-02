/** Two local test accounts on the disposable room-playthrough stage. Never use a hosted database. */
import { chromium, type Page } from "playwright";
import postgres from "postgres";
import { accountToken, startRestServer, ANON_KEY, SERVICE_KEY } from "./server-fn-harness";
import { pageSampler } from "./room-playthrough/sampler";

const state = await Bun.file(process.argv[2] || "/tmp/room-playthrough.json").json();
if (
  !/^http:\/\/127\.0\.0\.1:\d+$/.test(state.origin) ||
  !/^\/tmp\/room-playthrough-[\w-]+$/.test(state.socketDir)
)
  throw Error("Local stage required");
// For the optional sign-in tour only, use a local GoTrue stand-in backed by
// the same disposable stage. Its in-memory inbox never sends a real email.
const inbox = process.argv.includes("--signin") ? await startRestServer(state.socketDir) : null;
// Both the server-side send and the browser-side verify need the same fake inbox.
// Run from the stage build directory or set PACE_BUILD to that directory.
const app = inbox
  ? Bun.spawn(["node", ".output/server/index.mjs"], {
      cwd: process.env.PACE_BUILD ?? process.cwd(),
      stdout: "ignore",
      stderr: "inherit",
      env: {
        ...process.env,
        PORT: "4408",
        HOST: "127.0.0.1",
        NITRO_PORT: "4408",
        NITRO_HOST: "127.0.0.1",
        SUPABASE_URL: inbox.url,
        SUPABASE_PUBLISHABLE_KEY: ANON_KEY,
        SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY,
      },
    })
  : null;
const sql = postgres({
  path: state.socketDir + "/.s.PGSQL.5432",
  user: "postgres",
  database: "postgres",
  max: 2,
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--disable-gpu"],
});
const start = Date.now();
const log = (width: number, event: string, extra?: unknown) =>
  console.log(JSON.stringify({ width, t: Date.now() - start, event, extra }));
async function seat(width: number) {
  const id = crypto.randomUUID(),
    n = 100000 + (crypto.getRandomValues(new Uint32Array(1))[0]! % 500000),
    name = "Test_" + n;
  const email = name.toLowerCase() + "@example.com";
  await sql.begin(async (tx) => {
    await tx`insert into auth.users(id,is_anonymous,email) values (${id},false,${email})`;
    await tx`SET LOCAL session_replication_role = replica`;
    await tx`insert into public.profiles(user_id,username,username_key,colour,date_of_birth,player_number) values (${id},${name},${name.toLowerCase()},1,date '1990-01-01',${n})`;
    await tx`insert into shop.testers(user_id,note) values (${id},'pace local')`;
  });
  const page = await browser.newPage({
    viewport: { width, height: width === 390 ? 844 : 667 },
    hasTouch: true,
    isMobile: true,
    serviceWorkers: "block",
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 2 });
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 80,
    downloadThroughput: 1250000,
    uploadThroughput: 250000,
  });
  page.on("pageerror", (e) => log(width, "error", e.message));
  await page.addInitScript(
    (s) => {
      Object.defineProperty(navigator, "webdriver", { get: () => false });
      localStorage.setItem("duelz-first-game:v1", "1");
      localStorage.setItem(
        "duelz-terms:v1",
        JSON.stringify({ version: 1, agreedAt: "2026-10-20T12:00:00.000Z" }),
      );
      if (s) localStorage.setItem("sb-127-auth-token", JSON.stringify(s));
    },
    inbox
      ? null
      : {
          user: {
            id,
            email,
            is_anonymous: false,
            aud: "authenticated",
            role: "authenticated",
            app_metadata: { provider: "email" },
            user_metadata: {},
          },
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          expires_in: 3600,
          refresh_token: "test-" + id,
          token_type: "bearer",
          access_token: accountToken(id),
        },
  );
  if (inbox) {
    await page.route(state.gateUrl + "/auth/v1/**", (route) => {
      const u = new URL(route.request().url());
      return route.continue({ url: inbox.url + u.pathname + u.search });
    });
  }
  if (process.argv.includes("--opening")) {
    const music: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/sounds/music")) music.push(r.url().split("/").pop()!);
    });
    await page.addInitScript(() => {
      localStorage.setItem(
        "duelz_sound_settings_v2",
        JSON.stringify({ music: { muted: true, volume: 0, lastVolume: 0.8, set: true } }),
      );
      const start = AudioBufferSourceNode.prototype.start;
      Object.assign(window, { loops: 0 });
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.loop) (window as unknown as { loops: number }).loops++;
        return start.apply(this, args);
      };
    });
    const front = process.argv.includes("--front");
    for (const path of front ? ["/daily", "/shop", "/rated", "/"] : ["/", "/daily", "/shop", "/"]) {
      await cdp.send("Network.clearBrowserCache");
      await page.goto(state.origin + path, { waitUntil: "commit" });
      await page.waitForSelector("[data-launch][data-done]", { state: "attached", timeout: 90000 });
      log(
        width,
        path,
        await page.evaluate(() => ({
          fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime,
          ttfb: Math.round(
            (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming)
              .responseStart,
          ),
          done: Math.round(performance.now()),
          text: document.body.innerText.slice(0, 60),
          transfer: performance
            .getEntriesByType("resource")
            .reduce((n, r) => n + (r as PerformanceResourceTiming).transferSize, 0),
        })),
      );
      if (!front && path === "/shop") {
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
        await cdp.send("Network.emulateNetworkConditions", {
          offline: false,
          latency: 80,
          downloadThroughput: 200000,
          uploadThroughput: 250000,
        });
      }
    }
    if (front) { await page.close(); return page; }
    await page.touchscreen.tap(3, 210);
    await page.waitForTimeout(12000);
    log(width, "muted", { music, loops: await page.evaluate(() => Reflect.get(window, "loops")) });
    await page.close();
    return page;
  }
  await page.goto(state.origin + "/settings", { waitUntil: "commit" });
  await page.waitForSelector("[data-launch][data-done]", { state: "attached", timeout: 90000 });
  const visit = async (url: string, sel: string) => {
    const then = Date.now();
    await page.evaluate((href) => {
      void window.__TSR_ROUTER__!.navigate({ href });
    }, url);
    const reached = await page.waitForSelector(sel, { timeout: 18000 }).then(
      () => true,
      () => false,
    );
    log(width, url, [
      reached,
      Date.now() - then,
      await page.evaluate(() => document.body.innerText.slice(0, 90)),
    ]);
  };
  if (inbox) {
    await visit("/account", "[data-account-email]");
    const step = async (name: string, perform: () => Promise<void>, selector: string) => {
      const t = Date.now();
      await perform();
      await page.waitForSelector(selector);
      log(width, name, Date.now() - t);
    };
    await step("email", () => page.click("[data-account-email]"), "#account-email");
    await page.fill("#account-email", email);
    await step("inbox", () => page.click("[data-account-send]"), "#account-code");
    const mail = inbox.mail.find((m) => m.to === email);
    if (!mail) throw Error("Local test delivery missing");
    await step(
      "welcome",
      () => page.fill("#account-code", mail.token),
      "[data-account-screen=welcome]",
    );
    return page;
  }
  await visit("/shop", "[data-shop-page=shop]");
  await visit("/shop?part=pass", "[data-shop-page=pass]");
  return page;
}
async function play(p: Page, daily: boolean) {
  const width = p.viewportSize()!.width;
  await p.evaluate(pageSampler);
  const href = daily ? "/daily" : "/rated?pick=puzzles&format=bo3";
  log(width, "open", href);
  await p.evaluate((href) => {
    void window.__TSR_ROUTER__!.navigate({ href });
  }, href);
  let last = "",
    since = Date.now(),
    sent = false,
    started = false;
  for (let i = 0; i < 1100; i++) {
    await p.waitForTimeout(400);
    const r = await p.evaluate(() => {
      const probe = (
        window as unknown as {
          __rp: { read: () => { screen: string; game?: string; key?: string } };
        }
      ).__rp.read();
      const rated = document
        .querySelector("[data-rated-screen]")
        ?.getAttribute("data-rated-screen");
      const body = document.body.innerText.replace(/\s+/g, " ").slice(0, 100);
      const count =
        document.querySelector("[data-countdown-stage]")?.getAttribute("data-count") ||
        document.querySelector(".intro-countdown-number")?.textContent;
      const screen = document.querySelector("[data-async-results]")
        ? "daily result"
        : count
          ? "digit " + count
          : rated || probe.screen;
      return { screen, body, game: probe.game, key: probe.key };
    });
    const label = r.screen.replace(/\d+s/g, "Ns").replace(/\d+:\d+/g, "time");
    if (last !== label) {
      last = label;
      since = Date.now();
      sent = false;
      log(width, label, r);
    }
    if (
      ["placement-result", "result", "daily result", "error"].includes(label) ||
      r.body.includes("Your Daily results")
    )
      break;
    if (!daily && await p.evaluate(() => {
      const accept = document.querySelector<HTMLButtonElement>("[data-offer-accept]:enabled");
      accept?.click();
      return !!accept;
    })) log(width, "accept", r);
    if (daily && !started)
      started = await p.evaluate(() => {
        const button = document.querySelector<HTMLButtonElement>("[data-daily-play]:enabled");
        button?.click();
        return !!button;
      });
    if (label === "game" && Date.now() - since > 4000 && !sent) {
      sent = await p.evaluate(() =>
        (window as unknown as { __rp: { submit: (s: string) => boolean } }).__rp.submit(""),
      );
    }
    if (Date.now() - since > 3000)
      await p.evaluate(() => {
        const b = [...document.querySelectorAll("button")].find(
          (x) => !x.disabled && /^(ready|continue|next round|next game)$/i.test(x.innerText.trim()),
        );
        b?.click();
      });
    if (Date.now() - since > 155000) break;
  }
}
try {
  // Warm the two seats independently. Start the search together.
  if (app) {
    state.origin = "http://127.0.0.1:4408";
    for (let i = 0; i < 120; i++) {
      if (app.exitCode !== null) throw Error("Sign-in test server exited");
      if (
        await fetch(state.origin + "/terms").then(
          (r) => r.ok,
          () => false,
        )
      )
        break;
      await Bun.sleep(250);
    }
  }
  const pages = [await seat(390), await seat(375)];
  if (!inbox && !process.argv.includes("--shop") && !process.argv.includes("--opening"))
    await Promise.all(pages.map((p) => play(p, process.argv.includes("--daily"))));
} finally {
  await browser.close();
  app?.kill("SIGKILL");
  await inbox?.stop();
  await sql.end();
}
