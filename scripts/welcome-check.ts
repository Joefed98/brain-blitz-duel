/**
 * The first-time welcome in the running app (docs/welcome.md, signed 25 Dec 2026): a brand new phone from its first open to
 * "What next?", frame by frame. Who is owed it is first-impressions-check's; the pictures are scripts/shots/welcome-sheets.ts.
 *
 *   puzzle   opening, choice, "your go", Ascend played to the end, its result, the name, What next?, a card, Back.
 *   arcade   the same through Blockzone's lesson and into its round: a short drag counts for nothing, no input is made for
 *            the player, the round starts empty and its log holds nothing from the lesson.
 *   slow     every answer held back: the card says it is on its way, Try again, a failed deal, the other card, no blank frame.
 *   links    a room's code, an invite, a challenge, the Daily and a game go where they point; a known player gets Home.
 *   offline  the connection lost on the choice and in the lesson; the app opened with none.
 *
 * Nowhere before the first game's result may anything ask for a name, an account or notifications; at no frame from the first
 * paint of the app to What next? may the screen be blank.
 *
 *   bun scripts/welcome-check.ts [--part=1/3] [--url=…] [--only=puzzle,slow]
 */
import type { Browser, Page, Route } from "playwright";

import { startServer } from "./arcade-perf";
import { launch } from "./round-flow/session";
import { at, bars, climb, FIRST_DEAL_MS, go, guide, makeMove, newPhone, pick, toChoice, type NewPhone } from "./round-flow/welcome";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const only = arg("only")?.split(",");
const [part, parts] = (arg("part") ?? "1/1").split("/").map(Number) as [number, number];
const failures: string[] = [];
let checks = 0;
const ok = (cond: boolean, message: string) => {
  checks++;
  if (!cond) {
    failures.push(message);
    console.log(`FAIL ${message}`);
  }
};

let origin = "";
let browser: Browser;
const PHONE: NewPhone = { width: 390, height: 844 };
const SMALL: NewPhone = { width: 375, height: 667 };

const nameOf = (route: Route) => {
  const id = route.request().url().split("_serverFn/")[1]?.split(/[?/]/)[0] ?? "";
  return Buffer.from(decodeURIComponent(id), "base64").toString();
};
/** Holds the deals back until told: let through, or failed. */
async function deals(page: Page) {
  const held: Route[] = [];
  let mode: "hold" | "pass" = "hold";
  await page.route("**/_serverFn/**", (route) => {
    if (!nameOf(route).includes("practiceGenerateFn") || mode === "pass") return route.fallback();
    held.push(route);
  });
  return {
    count: () => held.length,
    let: (m: "hold" | "pass") => void (mode = m),
    release: () => Promise.all(held.splice(0).map((r) => r.continue().catch(() => undefined))),
    fail: () => Promise.all(held.splice(0).map((r) => r.abort("failed").catch(() => undefined))),
  };
}
const text = (page: Page) => page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").trim());
/** The game's own clock, as a screen reader hears it: the first reading after the round has begun. */
const secondsLeft = async (page: Page): Promise<number> => {
  const label = await page.waitForFunction(() => /\d/.test(document.querySelector('.game-timer[role="timer"]')?.getAttribute("aria-label") ?? "") && document.querySelector('.game-timer[role="timer"]')!.getAttribute("aria-label"), undefined, { timeout: 15_000 });
  await label.dispose();
  // The clock's first tick has set it (the first frame carries the lesson's last reading).
  await page.waitForTimeout(400);
  const said = (await page.locator('.game-timer[role="timer"]').getAttribute("aria-label")) ?? "";
  const minutes = /(\d+) ?min/.exec(said);
  const seconds = /(\d+) ?s/.exec(said);
  return minutes || seconds ? Number(minutes?.[1] ?? 0) * 60 + Number(seconds?.[1] ?? 0) : Number(/\d+/.exec(said)![0]);
};
const stored = (page: Page, key: string) => page.evaluate((k) => localStorage.getItem(k), key);

/** From here on notes any frame with nothing on it, and anything on screen that asks for a name, an account or notifications. */
const WATCH = () => {
  const w = window as unknown as { __blank: string[]; __asks: string[]; __steps: string[] };
  w.__blank = [];
  w.__asks = [];
  w.__steps = [];
  let started = false;
  const big = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.width > 40 && r.height > 14 && r.bottom > 0 && r.top < innerHeight;
  };
  const look = () => {
    requestAnimationFrame(look);
    if (!document.body) return;
    const things = [...document.querySelectorAll("[data-launch-splash], .start-hold, [data-game-stage] canvas, [data-ascend-spot], .wl-card, .wl-name-sheet, .wl-ready, [data-round-end-box]")].filter(big);
    started ||= things.length > 0;
    const step = document.querySelector("[data-welcome]")?.getAttribute("data-welcome") ?? (document.querySelector("[data-game-stage]") ? "play" : "-");
    if (w.__steps.at(-1) !== step) w.__steps.push(step);
    if (started && things.length === 0 && /practice/.test(location.pathname)) w.__blank.push(`${Math.round(performance.now())} ms after ${w.__steps.slice(-2).join(" > ")}`);
    if (step === "name" || step === "next" || w.__steps.includes("name")) return;
    const asks = [...document.querySelectorAll("input:not([aria-label='Search games']), textarea, [data-save-progress], [data-notification-ask], [data-push-ask]")].filter(big);
    if (asks.length && /practice/.test(location.pathname)) w.__asks.push(asks[0]!.outerHTML.slice(0, 120));
  };
  requestAnimationFrame(look);
};
const watched = (page: Page) => page.evaluate(() => ({ blank: (window as never as { __blank: string[] }).__blank, asks: (window as never as { __asks: string[] }).__asks, steps: (window as never as { __steps: string[] }).__steps }));
async function fresh(o: NewPhone): Promise<{ page: Page; errors: string[] }> {
  const page = await newPhone(browser, o);
  await page.context().addInitScript(WATCH);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message.split("\n")[0]!));
  return { page, errors };
}

const scenarios: Record<string, (o: NewPhone, tag: string) => Promise<void>> = {
  async puzzle(o, tag) {
    const { page, errors } = await fresh({ ...o, splash: true });
    await toChoice(page, origin);
    if (o.cpu) {
      await page.waitForTimeout(1500);
      await (await page.context().newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: o.cpu });
    }
    ok(await page.locator(`${at("choice")} .wl-card`).count().then((n) => n === 2), `${tag}: the choice is two cards`);
    ok(/Puzzle or arcade\?/.test(await text(page)) && /Ascend Tap the numbers in order/.test(await text(page)) && /Blockzone Drop blocks to fill rows/.test(await text(page)), `${tag}: the choice's words`);
    ok((await stored(page, "duelz-first-game:v1")) === "open", `${tag}: still owed while the player looks`);
    await pick(page, "puzzle");
    ok((await stored(page, "duelz-first-game:v1")) === "1", `${tag}: over once a game is dealt`);
    ok(/^\/practice$/.test(new URL(page.url()).pathname) && !page.url().includes("first"), `${tag}: the address is Practice's own again`);
    const lowest = await page.locator('[data-ascend-spot="0"]').textContent();
    ok((await page.locator(".wl-tip").textContent()) === `Tap ${lowest!.trim()}`, `${tag}: the tip names the board's lowest number`);
    // Every other coin is out of reach: nothing but the lowest answers, by touch or by keyboard.
    const others = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("[data-ascend-spot]")].filter((el) => {
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return el.contains(hit) || (!el.hasAttribute("inert") && el.dataset["ascendSpot"] !== "0");
      }).map((el) => el.dataset["ascendSpot"]),
    );
    ok(others.join() === "0", `${tag}: only the lowest coin can be reached (${others.join()})`);
    await page.waitForTimeout(1500);
    ok(await page.locator(guide("try")).isVisible(), `${tag}: it waits for the player`);
    ok((await page.locator("[data-ascend-spot] .ascend-coin.is-done, [data-ascend-spot] .ascend-coin[data-state='done']").count()) === 0, `${tag}: no coin is found for them`);
    await makeMove(page, "puzzle");
    await page.waitForSelector(guide("ready"));
    // ascendRev 3 (#989, 26 Dec 2026): Ascend on Easy is a 40-second round, where it was a minute.
    ok(/Now all 16, lowest first You get 40 seconds\. Go/.test(await text(page)), `${tag}: That's it, all 16, 40 seconds, Go`);
    await go(page);
    const left = await secondsLeft(page);
    ok(left >= 35 && left <= 40, `${tag}: the round's whole 40 seconds start on Go (${left} s left)`);
    await climb(page);
    const box = page.locator("[data-round-end-box] button:not([disabled])").first();
    await box.waitFor({ timeout: 30_000 });
    ok((await stored(page, "duelz_display_name")) === null, `${tag}: no name before the result`);
    await box.click();
    await page.waitForSelector(at("name"));
    const made = await page.locator("[data-welcome-name-input]").inputValue();
    ok(made.length > 0 && made.length <= 16 && (await stored(page, "duelz_display_name")) === made, `${tag}: a made-up name, kept at once (${made})`);
    ok(/^\d+$/.test((await page.locator("[data-welcome-score]").textContent()) ?? ""), `${tag}: the stored score is on the plate`);
    ok(await page.locator("[data-round-layout]").first().evaluate((el) => el.hasAttribute("inert")), `${tag}: the game behind the name can't be reached`);
    const keep = page.locator("[data-welcome-keep]");
    ok((await keep.textContent())?.trim() === "Keep this name", `${tag}: the button reads Keep this name`);
    await page.locator("[data-welcome-name-input]").fill("   ");
    ok(await keep.isDisabled(), `${tag}: a blank name can't be kept`);
    await page.locator("[data-welcome-name-input]").fill("TheInventor_2026_and_more");
    ok((await page.locator("[data-welcome-name-input]").inputValue()) === "TheInventor_2026", `${tag}: a name stops at 16`);
    await keep.click();
    await page.waitForSelector(at("next"));
    ok((await stored(page, "duelz_display_name")) === "TheInventor_2026", `${tag}: the typed name is kept`);
    const seen = await watched(page);
    ok(seen.blank.length === 0, `${tag}: no blank frame from the first paint to What next? (${seen.blank.slice(0, 3).join("; ")})`);
    ok(seen.asks.length === 0, `${tag}: nothing asks for anything before the result (${seen.asks[0] ?? ""})`);
    ok(seen.steps.filter((s) => s !== "-").join(" > ") === "choice > try > play > name > next", `${tag}: the steps, in order, each once (${seen.steps.join(" > ")})`);
    const cards = await page.locator(`${at("next")} .wl-card`).evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset["card"]));
    ok(!cards.includes("ranked"), `${tag}: no Ranked card while rated play is for testers (${cards.join()})`);
    ok(cards[0] === "friends", `${tag}: Friends is offered`);
    await page.locator(`${at("next")} [data-card="friends"]`).click();
    await page.waitForURL("**/rooms");
    await page.goBack();
    await page.waitForURL((u) => u.pathname === "/", { timeout: 15_000 });
    await page.waitForTimeout(800);
    ok(!(await page.locator("[data-welcome]").count()), `${tag}: Back from there is Home, not the welcome`);
    await page.reload();
    await page.waitForTimeout(1200);
    ok(new URL(page.url()).pathname === "/" && !(await page.locator("[data-welcome]").count()), `${tag}: it never shows again`);
    ok(errors.length === 0, `${tag}: no page errors (${errors[0] ?? ""})`);
    await page.context().close();
  },

  async arcade(o, tag) {
    const { page, errors } = await fresh(o);
    await toChoice(page, origin);
    await pick(page, "arcade");
    await page.waitForTimeout(1500);
    const before = await bars(page);
    ok(await page.locator(guide("try")).isVisible() && before.to.x - before.from.x > 60, `${tag}: the bar waits, short of the gap`);
    // One column's drag, let go: the bar moves with the finger and nothing falls.
    const cell = (before.to.x - before.from.x) / 3;
    await page.mouse.move(before.from.x, before.from.y);
    await page.mouse.down();
    await page.mouse.move(before.from.x + cell * 1.2, before.from.y, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(700);
    const moved = await bars(page);
    ok(Math.abs(moved.from.x - before.from.x - cell) < 4 && Math.abs(moved.from.y - before.from.y) < 2, `${tag}: a short drag moves it one column and lets nothing fall`);
    ok(await page.locator(guide("try")).isVisible(), `${tag}: and the lesson still waits`);
    await makeMove(page, "arcade");
    await page.waitForSelector(guide("ready"), { timeout: 10_000 });
    ok(/Now fill all the rows you can You get 90 seconds\. Go/.test(await text(page)), `${tag}: That's it, the rows, 90 seconds, Go`);
    await go(page);
    const left = await secondsLeft(page);
    const score = await page.evaluate(() => document.querySelector("[data-frame-score]")?.textContent ?? "");
    ok(left >= 84 && !/[1-9]/.test(score), `${tag}: the round starts whole, its score at nought (${left} s left, "${score}")`);
    const seen = await watched(page);
    ok(seen.blank.length === 0 && seen.asks.length === 0, `${tag}: no blank frame and nothing asked (${[...seen.blank, ...seen.asks].slice(0, 2).join("; ")})`);
    ok(errors.length === 0, `${tag}: no page errors (${errors[0] ?? ""})`);
    await page.context().close();
  },

  async slow(o, tag) {
    const { page, errors } = await fresh(o);
    const deal = await deals(page);
    await toChoice(page, origin);
    const card = (kind: string) => page.locator(`${at("choice")} [data-card="${kind}"]`);
    await card("puzzle").click();
    ok(await card("puzzle").locator("[data-welcome-getting]").isVisible(), `${tag}: the picked card says its game is on the way at once`);
    await card("puzzle").click();
    await page.waitForTimeout(300);
    ok(deal.count() === 1, `${tag}: a second tap asks for nothing more (${deal.count()})`);
    await page.waitForSelector("[data-welcome-note]", { timeout: 8000 });
    ok(/This is taking longer than usual\. Try again/.test(await text(page)), `${tag}: after a few seconds it says so, with Try again`);
    await deal.fail();
    // Practice asks twice before it gives up.
    for (let i = 0; i < 20 && !/Couldn’t get your game/.test(await text(page)); i++) {
      await page.waitForTimeout(250);
      await deal.fail();
    }
    ok(/Couldn’t get your game\. Check your signal, then try again\./.test(await text(page)), `${tag}: a deal that fails keeps the choice up and says why`);
    await page.locator("[data-welcome-note] button").click();
    await page.waitForSelector("[data-welcome-getting]");
    await card("arcade").click();
    ok(await card("arcade").locator("[data-welcome-getting]").isVisible(), `${tag}: the other card can still be picked`);
    deal.let("pass");
    await deal.release();
    await page.waitForSelector(guide("try"), { timeout: FIRST_DEAL_MS });
    ok((await page.locator(`${at("try")}[data-kind="arcade"]`).count()) === 1, `${tag}: the last card picked is the game that opens`);
    const seen = await watched(page);
    ok(seen.blank.length === 0, `${tag}: no blank frame (${seen.blank.slice(0, 3).join("; ")})`);
    ok(errors.length === 0, `${tag}: no page errors (${errors[0] ?? ""})`);
    await page.context().close();
  },

  async links(o, tag) {
    const open = async (path: string, want: RegExp, storage: Record<string, string> = {}, owed = false) => {
      const { page } = await fresh({ ...o, storage });
      await page.goto(`${origin}${path}`, { waitUntil: "load", timeout: 120_000 });
      await page.waitForURL((u) => want.test(u.href.slice(origin.length)), { timeout: 15_000 }).catch(() => undefined);
      await page.waitForTimeout(1000);
      const url = page.url().slice(origin.length);
      ok(want.test(url) && (await page.locator("[data-welcome]").count()) === 0, `${tag}: ${path} lands where it points (${url})`);
      await page.goto(`${origin}/`, { waitUntil: "load" });
      await page.waitForTimeout(1000);
      // Changed 27 Dec 2026 (Joe: a dead or failed invitation does not use up the guided first game).
      if (owed) ok(await page.waitForSelector("[data-welcome]", { timeout: 30_000 }).then(() => true, () => false), `${tag}: and the welcome is still offered after the invitation ${path}`);
      else ok(new URL(page.url()).pathname === "/" && (await page.locator("[data-welcome]").count()) === 0, `${tag}: and the welcome never follows ${path}`);
      await page.context().close();
    };
    await Promise.all([open("/duel/ABCD", /^\/duel\/ABCD/, {}, true), open("/challenge?code=K7QM2X", /^\/challenge\?code=/, {}, true), open("/daily?kind=puzzle", /^\/daily\?kind=puzzle/)]);
    await Promise.all([open("/practice?page=numhunt", /^\/practice\?page=numhunt/), open("/", /^\/$/, { duelz_onboarding_seen: "1" }), open("/practice?first=1", /^\/$/, { duelz_display_name: "Beck" })]);
  },

  async offline(o, tag) {
    const { page } = await fresh(o);
    await toChoice(page, origin);
    await page.waitForTimeout(1500);
    await page.context().setOffline(true);
    await page.locator(`${at("choice")} [data-card="puzzle"]`).click();
    await page.waitForSelector("[data-welcome-note], [data-welcome='try']", { timeout: 20_000 });
    const lost = await page.locator("[data-welcome-note]").count();
    ok(lost === 1 && (await page.locator(at("choice")).count()) === 1, `${tag}: with the connection lost the choice stays up and says so`);
    await page.context().setOffline(false);
    await page.locator("[data-welcome-note] button").click();
    await page.waitForSelector(guide("try"), { timeout: FIRST_DEAL_MS });
    // Lost again in the lesson: it is all on the phone by now.
    await page.context().setOffline(true);
    await makeMove(page, "puzzle");
    await go(page);
    await climb(page);
    await page.locator("[data-round-end-box] button:not([disabled]), [data-welcome='name'] [data-welcome-keep]").first().waitFor({ timeout: 40_000 });
    for (let i = 0; i < 40 && !(await page.locator(at("name")).count()); i++) {
      await page.evaluate(() => document.querySelector<HTMLElement>("[data-round-end-box] button:not([disabled])")?.click());
      await page.waitForTimeout(250);
    }
    ok((await page.locator(at("name")).count()) === 1, `${tag}: a round finished with no connection still comes to the name`);
    await page.locator("[data-welcome-keep]").click();
    await page.waitForSelector(at("next"));
    const seen = await watched(page);
    ok(seen.blank.length === 0, `${tag}: no blank frame (${seen.blank.slice(0, 3).join("; ")})`);
    await page.context().close();
  },
};

const server = await startServer(arg("url"), 5340 + part, 6144);
origin = server.origin;
browser = await launch();
try {
  const runs: [string, NewPhone, string][] = [
    ["puzzle", PHONE, "puzzle 390"],
    ["arcade", PHONE, "arcade 390"],
    ["slow", SMALL, "slow 375"],
    ["links", PHONE, "links 390"],
    ["offline", PHONE, "offline 390"],
    ["puzzle", { ...SMALL, reducedMotion: true, cpu: 4 }, "puzzle 375, Reduce Motion, a slow phone"],
    ["arcade", { ...SMALL, reducedMotion: true }, "arcade 375, Reduce Motion"],
    ["puzzle", { width: 1440, height: 900, desktop: true }, "puzzle on a computer"],
    ["arcade", { width: 1440, height: 900, desktop: true }, "arcade on a computer"],
  ];
  const mine = runs.filter(([name], i) => (only ? only.includes(name) : i % parts === part - 1));
  for (const [name, o, tag] of mine) {
    const from = Date.now();
    try {
      await scenarios[name]!(o, tag);
    } catch (e) {
      ok(false, `${tag}: ${String(e).split("\n").slice(0, 3).join(" ").slice(0, 300)}`);
    }
    console.log(`  ${tag}: ${((Date.now() - from) / 1000).toFixed(1)} s`);
  }
} finally {
  await browser.close();
  // The server is its own process group: stopping only the launcher would leave it running.
  if (server.proc?.pid) try { process.kill(-server.proc.pid); } catch { /* gone */ }
}
console.log(failures.length ? `FAIL: ${failures.length} of ${checks} welcome checks` : `PASS: ${checks} welcome checks`);
process.exit(failures.length ? 1 : 0);
