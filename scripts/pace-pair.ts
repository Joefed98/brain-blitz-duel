/** Two local test accounts on the disposable room-playthrough stage. Never use a hosted database. */
import { chromium, type Page } from "playwright";
import postgres from "postgres";
import { accountToken } from "./server-fn-harness";
import { pageSampler } from "./room-playthrough/sampler";

const state = await Bun.file(process.argv[2] || "/tmp/room-playthrough.json").json();
if (
  !/^http:\/\/127\.0\.0\.1:\d+$/.test(state.origin) ||
  !/^\/tmp\/room-playthrough-[\w-]+$/.test(state.socketDir)
)
  throw Error("Local stage required");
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
    n = 100000 + Math.floor(Math.random() * 500000),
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
      localStorage.setItem("sb-127-auth-token", JSON.stringify(s));
    },
    {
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
  const pages = [await seat(390), await seat(375)];
  await Promise.all(pages.map((p) => play(p, process.argv.includes("--daily"))));
} finally {
  await browser.close();
  await sql.end();
}
