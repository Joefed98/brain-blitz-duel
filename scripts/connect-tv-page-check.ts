/**
 * connect-tv-page-check (2 Jan 2027, docs/rooms-tv-jan2.md): Connect a TV's own pages in headless Chromium, the server stood in.
 *
 *  1. The TV: waits with its code and its square; takes its room; OK turns the sound on; says the room is lost after ten seconds and comes
 *     back by itself; goes back to waiting when it is let go. Nothing under 28 px at 1920 × 1080, nothing cut, nothing off the screen.
 *  2. A TV nobody let in is exactly the page it was, and asks nothing.
 *  3. The phone: the camera reads the TV's square with the app's own reader, once, and is let go as the page closes; a wrong code says why.
 *
 *   bun scripts/connect-tv-page-check.ts [--origin=<a harness server already running>]
 */
import { chromium } from "playwright";

import { startSafeAreaServer } from "./safe-area-server";
import { openThemeScreen } from "./theme-screens";
import { giveRoom, openTvPage, tvLobby } from "./room-features/tv-page";
import { camera, FEATURES_ON, tvRoom, waitingTv } from "./screens/room-features";

let passed = 0;
let failed = 0;
const check = (ok: boolean, what: string) => {
  if (ok) passed++;
  else failed++;
  console.log(`  ${ok ? "PASS" : "FAIL"} ${what}`);
};

const running = process.argv.find((a) => a.startsWith("--origin="))?.slice(9);
const server = running ? { origin: running, close: async () => undefined } : await startSafeAreaServer({ cacheDir: "node_modules/.vite-connect-tv", buildId: "connect-tv" });
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const calls = (names: string[]) => `(() => ((window.__harness && window.__harness.calls) || []).filter((c) => ${JSON.stringify(names)}.includes(c)).length)()`;

/** Every piece of text on the stage: its size as drawn, whether it is cut, and whether it is on the screen. */
const READ_STAGE = `(() => {
  const stage = document.querySelector("[data-tv-pair]");
  const bad = [];
  const walk = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement;
    if (el.closest(".tp-disc")) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    const size = parseFloat(getComputedStyle(el).fontSize) * (parseFloat(getComputedStyle(el.parentElement).zoom) || 1) * (parseFloat(getComputedStyle(el).zoom) || 1);
    if (size < 28) bad.push(n.textContent + " " + size + "px");
    if (r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) bad.push(n.textContent + " off the screen");
    if (/…/.test(n.textContent) || getComputedStyle(el).textOverflow === "ellipsis") bad.push(n.textContent + " cut");
  }
  return bad;
})()`;

const tv = async () => {
  const page = await openTvPage(browser, server.origin);
  await page.waitForSelector('[data-tv-pair="waiting"] [data-tv-pair-code="K7R4MX"]', { timeout: 60_000, state: "attached" });
  check((await page.locator("[data-tv-pair-qr]").getAttribute("data-tv-pair-qr")) === "https://joulz.uk/tv?pair=K7R4MX", "the TV waits with its code and the square of it");
  let bad = (await page.evaluate(READ_STAGE)) as string[];
  check(bad.length === 0, `waiting: every word 28 px or more, whole and on the screen${bad.length ? ` (${bad.join("; ")})` : ""}`);

  await page.keyboard.press("Enter");
  await page.waitForSelector("[data-tv-entry]", { timeout: 5_000 });
  await page.keyboard.press("Escape");
  check(await page.waitForSelector('[data-tv-pair="waiting"]', { timeout: 5_000 }).then(() => true, () => false), "OK opens the place to type a phone's code, and Back waits again");

  const t0 = Date.now();
  await giveRoom(page, tvLobby());
  await page.waitForSelector('[data-tv-pair="connected"]', { timeout: 15_000 });
  const took = Date.now() - t0;
  check(took < 6_000, `its room is up within a few seconds of the phone's yes (${took} ms here)`);
  check((await page.locator("[data-tv-pair-people]").getAttribute("data-tv-pair-people")) === "6", "everyone in the room is on it");
  await page.waitForTimeout(900);
  bad = (await page.evaluate(READ_STAGE)) as string[];
  check(bad.length === 0, `connected: every word 28 px or more, whole and on the screen${bad.length ? ` (${bad.join("; ")})` : ""}`);
  await page.keyboard.press("Enter");
  check(await page.waitForFunction(() => /^There you are\.$/.test(document.querySelector(".tp-say span")?.textContent ?? ""), undefined, { timeout: 3_000 }).then(() => true, () => false), "OK turns the sound on, and the line says no more about it");
  check(await page.waitForSelector("[data-tv-screen]", { timeout: 10_000 }).then(() => true, () => false), "and the room's own screens take over");

  await page.evaluate(() => void ((window as unknown as Record<string, unknown>)["__harnessTvFail"] = true));
  const gone = Date.now();
  await page.waitForSelector('[data-tv-pair="lost"]', { timeout: 30_000 });
  check(Date.now() - gone >= 9_000, `a TV with no answer says so after ten seconds, not at once (${Math.round((Date.now() - gone) / 1000)} s)`);
  check((await page.locator("[data-tv-pair-code]").getAttribute("data-tv-pair-code")) === "K7R4MX", "with the code that gets it back");
  bad = (await page.evaluate(READ_STAGE)) as string[];
  check(bad.length === 0, `lost: every word 28 px or more, whole and on the screen${bad.length ? ` (${bad.join("; ")})` : ""}`);
  await page.evaluate(() => void ((window as unknown as Record<string, unknown>)["__harnessTvFail"] = false));
  check(await page.waitForSelector("[data-tv-screen]", { timeout: 10_000 }).then(() => true, () => false), "and comes back by itself when it is answered");

  await page.evaluate(() => {
    const stand = (window as unknown as { __harnessTvPair: Record<string, unknown> }).__harnessTvPair;
    stand["poll"] = { state: "gone" };
    stand["open"] = { ok: true, code: "ZZ77YY", secret: "t".repeat(48), expiresInMs: 600_000 };
    setTimeout(() => (stand["poll"] = { state: "waiting", expiresInMs: 600_000 }), 4_500);
  });
  check(await page.waitForSelector('[data-tv-pair="waiting"] [data-tv-pair-code="ZZ77YY"]', { timeout: 15_000, state: "attached" }).then(() => true, () => false), "let go by a phone, it waits again with a new code");
  await page.context().close();

  const full = await openTvPage(browser, server.origin, { w: 1280, h: 720 });
  await full.waitForSelector('[data-tv-pair="waiting"] [data-tv-pair-code]', { timeout: 60_000, state: "attached" });
  await giveRoom(full, tvLobby(["AlexandriaRiver1", "Sam", "Kit", "Bartholomew_Smit", "Priya", "TheInventor_2026", "Jo", "MontgomeryWilks1", "Nkechi", "Dev", "Hana", "Freya", "Rowan", "Bilal", "Noor", "Leo"]));
  await full.waitForSelector('[data-tv-pair="connected"]', { timeout: 15_000 });
  await full.waitForTimeout(900);
  bad = (await full.evaluate(READ_STAGE)) as string[];
  check(bad.length === 0, `sixteen in the room, on a 1280 × 720 TV: every name whole and on the screen${bad.length ? ` (${bad.join("; ")})` : ""}`);
  await full.context().close();
};

const shut = async () => {
  for (const [name, options] of [["switched off", { built: false }], ["not let in", { letIn: false }]] as const) {
    const page = await openTvPage(browser, server.origin, options);
    await page.waitForSelector("[data-tv-entry]", { timeout: 60_000 });
    await page.waitForTimeout(2_500);
    check((await page.locator("[data-tv-pair]").count()) === 0 && (await page.evaluate(calls(["pairOpenFn", "pairPollFn"]))) === 0, `a TV ${name}: the page it was, and nothing asked`);
    await page.context().close();
  }
};

const phone = async () => {
  const screen = { name: "connect-tv", mode: "room" as const, room: tvRoom, globals: { ...FEATURES_ON, __harnessTvPair: { status: { tv: "none", mine: false }, claim: { ok: true, host: "Sam" } } } };
  const { context, page } = await openThemeScreen(browser, server.origin, screen, { name: "phone", w: 390, h: 844 } as never);
  const open = async () => {
    await page.locator("[data-room-menu]").first().click();
    await page.getByText("Connect a TV", { exact: true }).first().click();
  };
  await camera(page, waitingTv(), true);
  const t0 = Date.now();
  await open();
  check(await page.waitForSelector("[data-connect-tv='connected']", { timeout: 15_000 }).then(() => true, () => false), `the phone reads the TV's square with the app's own reader and connects (${Date.now() - t0} ms from the tap)`);
  await page.waitForTimeout(600);
  check((await page.evaluate(calls(["pairClaimFn"]))) === 1, "it asks once");
  check((await page.evaluate(() => (window as unknown as { __cameraTracks: MediaStreamTrack[] }).__cameraTracks.every((t) => t.readyState === "ended"))) === true, "and the camera is off");
  await page.getByRole("button", { name: "Back to the lobby" }).click();
  check((await page.locator("[data-connect-tv]").count()) === 0, "Back to the lobby leaves the room as it was");
  await context.close();

  const wrong = await openThemeScreen(browser, server.origin, { ...screen, globals: { ...FEATURES_ON, __harnessTvPair: { status: { tv: "none", mine: false }, claim: { ok: false, reason: "code" } } } }, { name: "phone", w: 375, h: 667 } as never);
  await camera(wrong.page, null);
  await wrong.page.locator("[data-room-menu]").first().click();
  await wrong.page.getByText("Connect a TV", { exact: true }).first().click();
  await wrong.page.waitForSelector("[data-camera='off']", { timeout: 15_000 });
  const box = wrong.page.getByRole("textbox", { name: "TV code" });
  await box.fill("k7r 4mb");
  await wrong.page.waitForSelector("[data-problem]", { timeout: 5_000 });
  check((await wrong.page.locator("[data-problem]").innerText()).includes("No TV is showing that code") && (await box.inputValue()) === "", "a wrong code says so, and the boxes are empty for another go");
  await wrong.page.keyboard.press("Escape");
  check((await wrong.page.locator("[data-connect-tv]").count()) === 0, "Escape closes it");
  await wrong.context.close();
};

try {
  await Promise.all([tv(), shut(), phone()].map((p) => p.catch((e: unknown) => check(false, `threw: ${String(e).slice(0, 300)}`))));
} finally {
  await browser.close();
  await server.close();
}
console.log(`connect-tv-page-check: ${passed} passed, ${failed} failed`);
console.log(failed ? "FAIL" : "PASS: the TV's pages and the phone's, from waiting to let go.");
process.exit(failed ? 1 : 0);
