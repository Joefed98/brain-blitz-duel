/**
 * offline-start-check (25 Dec 2026; docs/offline-practice.md "An app that could not start"): the start guard in the root's
 * own boot script (src/lib/offline/online.ts OFFLINE_BOOT), in headless Chromium on a page whose start-up module this
 * check's small server fails, holds or serves.
 *
 *   1. A start-up module that fails once: the page opens again by itself and starts.
 *   2. One that always fails: opened again once, not in a loop; then it says so and offers Try again, which opens it again
 *      and starts it once the files come.
 *   3. One that never arrives with no signal: opened again after START_LIMIT_MS, not before.
 *   4. The same with a signal: left alone (a slow connection is not a failed start).
 *   5. Once the app has started, a module that fails later opens nothing again.
 *   6. The script is the one the root writes, and is covered by the policy's hashes.
 *
 *   bun scripts/offline-start-check.ts
 */
import { readFileSync } from "node:fs";

import { chromium } from "playwright";

import { OFFLINE_BOOT, START_LIMIT_MS } from "../src/lib/offline/online";
import { INLINE_BOOT_SCRIPTS } from "../src/lib/security/csp";
import { CHROMIUM } from "./offline-rounds-lib";

let passes = 0;
const failures: string[] = [];
const ok = (cond: unknown, label: string) => {
  if (cond) passes++;
  else failures.push(label);
};

type Module = "starts" | "fails" | "never comes";
let plan: Module[] = [];
let opens = 0;
let asked = 0;
const START = `document.querySelector("[data-launch]").setAttribute("data-done","")`;
const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  idleTimeout: 60,
  async fetch(req) {
    const { pathname } = new URL(req.url);
    if (pathname === "/") {
      opens++;
      return new Response(`<!doctype html><html><head><script>${OFFLINE_BOOT}</script></head><body><div data-launch></div><script type="module" async src="/assets/app.js"></script></body></html>`, { headers: { "content-type": "text/html; charset=utf-8" } });
    }
    if (pathname !== "/assets/app.js" && pathname !== "/assets/late.js") return new Response("", { status: 404 });
    const now = pathname === "/assets/late.js" ? "fails" : (plan[Math.min(asked++, plan.length - 1)] ?? "starts");
    if (now === "never comes") await new Promise(() => {});
    return now === "fails" ? new Response("gone", { status: 404 }) : new Response(START, { headers: { "content-type": "text/javascript", "cache-control": "no-store" } });
  },
});
const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});

async function open(modules: Module[], online = true) {
  plan = modules;
  opens = 0;
  asked = 0;
  const ctx = await browser.newContext();
  await ctx.addInitScript((on) => Object.defineProperty(Navigator.prototype, "onLine", { get: () => on }), online);
  const page = await ctx.newPage();
  await page.clock.install();
  await page.goto(`http://127.0.0.1:${server.port}/`, { waitUntil: "commit" });
  const started = () => page.locator("[data-launch][data-done]").waitFor({ state: "attached", timeout: 5000 }).then(() => true, () => false);
  return { ctx, page, started };
}

{
  const { ctx, started } = await open(["fails", "starts"]);
  ok((await started()) && opens === 2, `a module that fails once: opened again, and started (${opens} opens)`);
  await ctx.close();
}
{
  const { ctx, page, started } = await open(["fails"]);
  await page.waitForTimeout(1500);
  ok(opens === 2, `a module that always fails: opened again once, no more (${opens} opens)`);
  const again = page.getByRole("button", { name: "Try again", exact: true });
  ok((await again.count()) === 1 && /couldn’t open/.test(await page.getByRole("alert").innerText()), "then it says it couldn’t open, and offers Try again");
  await again.click();
  await page.waitForTimeout(500);
  ok(opens === 3 && (await again.count()) === 1, `still no files: Try again opens it again and is offered again (${opens} opens)`);
  plan = ["starts"];
  await again.click();
  ok((await started()) && (await again.count()) === 0, "and it starts once they come");
  await ctx.close();
}
{
  const { ctx, page, started } = await open(["never comes", "starts"], false);
  await page.clock.fastForward(START_LIMIT_MS - 1000);
  await page.waitForTimeout(300);
  ok(opens === 1, `no signal, not started yet: left alone before the limit (${opens} opens)`);
  await page.clock.fastForward(1500);
  ok((await started()) && opens === 2, `then opened again, and started (${opens} opens)`);
  await ctx.close();
}
{
  const { ctx, page } = await open(["never comes"], true);
  await page.clock.fastForward(START_LIMIT_MS * 3);
  await page.waitForTimeout(300);
  ok(opens === 1, `a slow start with a signal is left alone (${opens} opens)`);
  await ctx.close();
}
{
  const { ctx, page, started } = await open(["starts"], false);
  ok(await started(), "an app that starts, starts");
  await page.evaluate(() => {
    const s = document.createElement("script");
    s.type = "module";
    s.src = "/assets/late.js";
    document.body.append(s);
  });
  await page.clock.fastForward(START_LIMIT_MS * 2);
  await page.waitForTimeout(300);
  ok(opens === 1, `a started app is never opened again (${opens} opens)`);
  await ctx.close();
}
ok(INLINE_BOOT_SCRIPTS.includes(OFFLINE_BOOT) && readFileSync("src/routes/__root.tsx", "utf8").includes("__html: OFFLINE_BOOT"), "the root writes this script, and the policy's hashes cover it");

await browser.close();
await server.stop(true);
console.log(`offline-start-check: ${passes} passed, ${failures.length} failed`);
for (const f of failures) console.log(`  FAIL ${f}`);
process.exit(failures.length ? 1 : 0);
