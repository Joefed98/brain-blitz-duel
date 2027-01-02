/**
 * Uses the built pages as a player would: real taps on a 375x667 phone, in every mode of both treatments.
 *
 *   bun docs/design/intro-guides-jan2/tools/tries.ts <out dir> <shots dir>
 */
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const [out, shots] = process.argv.slice(2).filter((a) => !a.startsWith("--")).map((p) => resolve(p)) as [string, string];
const server = Bun.serve({ port: 0, fetch: async (req) => { const f = Bun.file(join(out, decodeURIComponent(new URL(req.url).pathname))); return (await f.exists()) ? new Response(f) : new Response("none", { status: 404 }); } });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let bad = 0;
const ok = (what: string, good: boolean) => {
  if (!good) bad++;
  console.log(`${good ? "ok  " : "BAD "} ${what}`);
};
const open = async (t: string, hash: string, size = { width: 375, height: 667 }, touch = true) => {
  const page = await browser.newPage({ viewport: size, hasTouch: touch, isMobile: touch });
  page.on("pageerror", (e) => ok(`${t} ${hash}: ${e.message.slice(0, 160)}`, false));
  await page.goto(`http://127.0.0.1:${server.port}/${t}/index.html#${hash}`);
  return page;
};
type P = Awaited<ReturnType<typeof open>>;
const at = async (p: P) => (await p.locator(".g-film").getAttribute("data-at")) ?? "";
const title = (p: P) => p.locator(".g-words h1 > span:first-child, .g-step[data-open] .jz-heading").first().textContent();
const only = process.argv.find((a) => a.startsWith("--first="))?.slice(8);
const jobs = [
  async () => {
    const p = await open("board", "");
    await p.screenshot({ path: join(shots, "x-board-index.png") });
    await p.getByRole("button", { name: /Shikaku/ }).tap();
    await p.locator(".g-film[data-at]").waitFor();
    await p.locator(".g-touch").tap({ position: { x: 300, y: 200 } });
    ok("A: a tap goes to the next step", (await title(p)) === "Drag corner to corner");
    await p.locator(".g-touch").tap({ position: { x: 40, y: 200 } });
    ok("A: a tap on the left goes back", (await title(p)) === "Cut it into rectangles");
    await p.getByRole("button", { name: "Next step" }).tap();
    ok("A: the arrow goes on", (await title(p)) === "Drag corner to corner");
    const cdp = await p.context().newCDPSession(p);
    await p.waitForTimeout(700);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 200, y: 350 }] });
    await p.waitForTimeout(150);
    const held = await at(p);
    await p.waitForTimeout(700);
    ok(`A: a held finger stops it (${held})`, held === (await at(p)));
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await p.waitForTimeout(400);
    ok("A: and it goes on when let go, on the same step", held !== (await at(p)) && (await title(p)) === "Drag corner to corner");
    await p.getByRole("button", { name: "Ready" }).tap();
    await p.locator(".g-count").waitFor();
    await p.screenshot({ path: join(shots, "x-board-count.png") });
    await p.locator(".g-done").waitFor({ timeout: 6000 });
    await p.screenshot({ path: join(shots, "x-board-done.png") });
    await p.getByRole("button", { name: /Next game/ }).tap();
    await p.locator(".g-film").waitFor();
    ok("A: Ready counts down, and the next game opens", (await title(p)) === "Make every word read");
    await p.getByRole("button", { name: "All six games" }).tap();
    ok("A: back to the six", await p.locator(".g-games").isVisible());
  },
  async () => {
    const p = await open("board", "game=shikaku&bare=1");
    await p.locator(".g-film[data-at]").waitFor();
    const t0 = Date.now();
    await p.locator(".g-kind[data-kind=master]").waitFor({ timeout: 30_000 });
    ok(`A: left alone it reaches the last step (${((Date.now() - t0) / 1000).toFixed(1)} s)`, true);
    await p.waitForTimeout(8500);
    ok("A: and stays on it", (await title(p)) === "Ask who can reach it");
  },
  ...(["board", "ladder"] as const).map((t) => async () => {
    const p = await open(t, "game=swapword&mode=room&bare=1");
    await p.locator(".g-film[data-at]").waitFor();
    const t0 = Date.now();
    await p.waitForTimeout(8000);
    await p.screenshot({ path: join(shots, `x-${t}-room.png`) });
    await p.getByRole("button", { name: "Ready" }).tap();
    await p.waitForTimeout(300);
    await p.screenshot({ path: join(shots, `x-${t}-room-ready.png`) });
    ok(`${t}: in a room, Ready waits for the others`, (await p.locator(".g-foot").innerText()).includes("Waiting for"));
    await p.locator(".g-count").waitFor({ timeout: 30_000 });
    ok(`${t}: the room starts when all are ready (${((Date.now() - t0) / 1000).toFixed(1)} s)`, true);
  }),
  async () => {
    const p = await open("board", "game=commonground&mode=room&bare=1");
    await p.locator(".g-film[data-at]").waitFor();
    const t0 = Date.now();
    await p.waitForTimeout(22_000);
    ok("room: the last step is reached before the end", (await title(p)) === "Hunt the new card");
    await p.locator(".g-count").waitFor({ timeout: 15_000 });
    ok(`room: it starts by itself (${((Date.now() - t0) / 1000).toFixed(1)} s)`, true);
  },
  async () => {
    const p = await open("ladder", "game=commonground&bare=1");
    await p.locator(".g-film[data-at]").waitFor();
    await p.locator(".g-step[data-next]").waitFor({ timeout: 15_000 });
    await p.screenshot({ path: join(shots, "x-ladder-next.png") });
    ok("B: it stays on the step, and points at the next", (await title(p)) === "Find the shared picture");
    await p.locator(".g-rung").nth(3).tap();
    ok("B: any step opens at a tap", (await title(p)) === "Hunt the new card");
  },
  ...(["board", "ladder"] as const).map((t) => async () => {
    const p = await open(t, "game=breaker&mode=again&bare=1");
    await p.locator(".g-film[data-at]").waitFor();
    await p.waitForTimeout(1500);
    await p.screenshot({ path: join(shots, `x-${t}-again.png`) });
    await p.getByRole("button", { name: "Show me how" }).tap();
    ok(`${t}: played before, Show me how opens the guide`, (await title(p)) === "Break the whole wall");
  }),
  async () => {
    const p = await open("board", "game=shikaku", { width: 1280, height: 950 }, false);
    await p.locator(".g-film[data-at]").waitFor();
    await p.waitForTimeout(600);
    await p.screenshot({ path: join(shots, "x-desk.png") });
    await p.getByRole("button", { name: "390 × 844" }).click();
    const box = (await p.locator(".g-phone").boundingBox())!;
    ok("on a computer the phone is 390 x 844", box.width === 390 && box.height === 844);
  },
];
if (only) jobs.splice(Number(only));
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) await job().catch((e: Error) => ok(e.message.split("\n").slice(0, 3).join(" "), false));
}));
console.log(bad ? `FAIL ${bad}` : "all ok");
process.exit(bad ? 1 : 0);
