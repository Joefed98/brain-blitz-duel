/**
 * Speed audit (Dec 2026), report only: what a player sees when a call fails or the connection goes. A fresh phone
 * (390×844 @3, 4× CPU) on Eagle Eye's page, in five cases: the deal answered after a 20 s stall; the deal refused
 * (connection reset); the grade refused; the grade stalled 20 s; the connection cut mid-round (and back after 10 s).
 * For each, what is on screen at 1, 5, 15 and 30 s (the visible text's key words, spinners and skeletons) and how long
 * until a usable screen (a stage, a reveal, or a message with a button).
 *   bun scripts/audit-dec-2026/speed-failures.ts [--runs=2]
 */
import { closeBrowser, newSession, ORIGIN, PHONE_M, sleep } from "./speed-lib";

const runs = Number(process.argv.find((a) => a.startsWith("--runs="))?.slice(7) ?? 2);
const DEAL = /\/_serverFn\/be950b557d545326/;
const GRADE = /\/_serverFn\/20351708c9acf44c/;
type Case = { name: string; setup: (s: Awaited<ReturnType<typeof newSession>>) => Promise<void>; at: "play" | "round" };
const stall = (ms: number) => async (r: import("playwright").Route) => { await sleep(ms); await r.continue().catch(() => undefined); };
const CASES: Case[] = [
  { name: "deal stalls 20 s", at: "play", setup: async (s) => { await s.ctx.route(DEAL, stall(20_000)); } },
  { name: "deal fails", at: "play", setup: async (s) => { await s.ctx.route(DEAL, (r) => r.abort("connectionreset")); } },
  { name: "grade fails", at: "round", setup: async (s) => { await s.ctx.route(GRADE, (r) => r.abort("connectionreset")); } },
  { name: "grade stalls 20 s", at: "round", setup: async (s) => { await s.ctx.route(GRADE, stall(20_000)); } },
  { name: "offline mid-round, back after 10 s", at: "round", setup: async () => {} },
];
const look = (p: import("playwright").Page) =>
  p.evaluate(() => {
    const t = (document.body.innerText || "").replace(/\s+/g, " ");
    const words = (t.match(/(couldn.t[^.]{0,40}|try again|retry|offline[^.]{0,30}|no signal|score pending|pending|making a puzzle|something went wrong|that one.s on us|waiting[^.]{0,30}|checking[^.]{0,30})/gi) ?? []).slice(0, 3);
    return {
      stage: !!document.querySelector("[data-game-stage]"),
      reveal: !!document.querySelector("[data-reveal-screen]"),
      countdown: !!document.querySelector(".intro-countdown-number"),
      spinner: !!document.querySelector("[aria-busy='true'], .animate-spin, [data-skeleton], .jz-skeleton"),
      words: [...new Set(words.map((w) => w.toLowerCase()))].join(" | "),
    };
  });
for (const c of CASES) {
  for (let r = 0; r < runs; r++) {
    const s = await newSession({ device: PHONE_M, cpu: 4, net: "fast", init: "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: Date.now(), version: 1}))" });
    const out: string[] = [];
    try {
      await s.page.goto(`${ORIGIN}/practice?page=symscan`, { timeout: 120_000 });
      await s.page.locator("button[data-game-page-play]").waitFor({ timeout: 90_000 });
      await sleep(1500);
      if (c.at === "play") await c.setup(s);
      await s.page.locator("button[data-game-page-play]").click();
      let t0 = Date.now();
      if (c.at === "round") {
        await s.page.locator("[data-game-stage]").waitFor({ timeout: 60_000 });
        await c.setup(s);
        if (c.name.startsWith("offline")) {
          await sleep(5000);
          await s.ctx.setOffline(true);
          await sleep(10_000);
          await s.ctx.setOffline(false);
        }
        // Eagle Eye's clock is 30 s: wait for its end.
        await s.page.waitForFunction(() => !document.querySelector("[data-game-stage]"), null, { timeout: 90_000, polling: 100 });
        t0 = Date.now();
      }
      let usable = -1;
      for (const at of [1, 5, 15, 30]) {
        while (Date.now() - t0 < at * 1000) {
          const l = await look(s.page);
          if (usable < 0 && (l.stage || l.reveal || l.countdown)) usable = Date.now() - t0;
          await sleep(200);
        }
        const l = await look(s.page);
        out.push(`${at}s: ${l.stage ? "stage" : l.reveal ? "reveal" : l.countdown ? "3-2-1" : "–"}${l.spinner ? " +spinner" : ""}${l.words ? ` "${l.words}"` : ""}`);
      }
      if (r === 0) await s.page.screenshot({ path: `/tmp/claude-0/s/105917764189/scratchpad/fail-${c.name.replace(/\W+/g, "-")}.png` });
      console.log(`${c.name.padEnd(36)} run ${r}: usable ${usable < 0 ? "not in 30 s" : `${usable} ms`} | ${out.join(" · ")}`);
    } catch (e) {
      console.log(`${c.name} run ${r}: ${(e as Error).message.split("\n")[0]!.slice(0, 140)}`);
    } finally {
      await s.ctx.close();
    }
  }
}
await closeBrowser();
