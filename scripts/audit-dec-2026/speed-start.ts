/**
 * Speed audit (Dec 2026), report only: Play on a game's page to the first playable frame, for every live game.
 * One fresh browser per game (a newcomer's first game of that kind): opens /practice?page=<id>, waits for it to
 * settle, then taps Play and times the first visible response, the 3-2-1, the live stage, and what was fetched.
 *   bun scripts/audit-dec-2026/speed-start.ts [--cpu=4] [--net=fast|3g] [--out=<json>] [ids…]
 */
import { writeFileSync } from "node:fs";
import { ACTIVE_PUZZLE_TYPES } from "../../src/lib/duel/catalogue";
import { closeBrowser, kb, newSession, ORIGIN, PHONE_M, sleep, speedState, type Net } from "./speed-lib";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const cpu = Number(arg("cpu") ?? 4);
const net = (arg("net") ?? "fast") as Net;
const ids = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const games = ids.length ? ids : [...ACTIVE_PUZZLE_TYPES];
const out: Record<string, unknown> = {};
for (const game of games) {
  const s = await newSession({ device: PHONE_M, cpu, net, init: "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: Date.now(), version: 1}))" });
  try {
    await s.page.goto(`${ORIGIN}/practice?page=${game}`, { timeout: 90_000 });
    const play = s.page.locator("button[data-game-page-play]").first();
    await play.waitFor({ timeout: 60_000 });
    await sleep(net === "fast" ? 2500 : 6000);
    s.resetBytes();
    const tap = await s.page.evaluate(() => performance.now());
    await play.click({ timeout: 10_000 });
    let countdown: number | null = null;
    let stage: number | null = null;
    let ready: number | null = null;
    const t0 = Date.now();
    while (Date.now() - t0 < 30_000 && stage == null) {
      const r = await s.page.evaluate(() => ({
        now: performance.now(),
        cd: !!document.querySelector(".intro-countdown-number"),
        st: !!document.querySelector("[data-game-stage]"),
        rd: [...document.querySelectorAll("button")].some((b) => /^ready$/i.test(b.textContent?.trim() ?? "") && !(b as HTMLButtonElement).disabled),
      }));
      if (r.cd && countdown == null) countdown = r.now;
      if (r.rd && ready == null) ready = r.now;
      if (r.st) stage = r.now;
      await sleep(30);
    }
    await sleep(1500);
    const st = await speedState(s.page);
    const firstResponse = st.muts.find((m) => m > tap + 2) ?? null;
    const log = s.requestsLog;
    const t = (u: string) => (r: (typeof log)[number]) => r.url.includes(u);
    const ts0 = log.length ? Math.min(...log.map((r) => r.start)) : 0;
    const sounds = log.filter(t("/sounds/"));
    const js = log.filter((r) => r.url.endsWith(".js"));
    const deal = log.filter(t("/_serverFn")).map((r) => Math.round((r.end - r.start) * 1000));
    const row = {
      firstResponseMs: firstResponse && Math.round(firstResponse - tap),
      countdownMs: countdown && Math.round(countdown - tap),
      stageMs: stage && Math.round(stage - tap),
      readyShown: ready != null,
      jsKB: kb(js.reduce((a, r) => a + r.size, 0)),
      jsFiles: js.length,
      soundKB: kb(sounds.reduce((a, r) => a + r.size, 0)),
      soundFiles: sounds.length,
      lastSoundAfterTapMs: sounds.length ? Math.round((Math.max(...sounds.map((r) => r.end)) - ts0) * 1000) : null,
      serverCalls: deal,
      imgKB: kb(log.filter((r) => /\.(webp|png|jpg|svg)/.test(r.url)).reduce((a, r) => a + r.size, 0)),
      longTasksAfterTap: st.longTasks.filter(([at]) => at > tap).map(([, d]) => d),
    };
    out[game] = row;
    console.log(game.padEnd(14), JSON.stringify(row));
  } catch (e) {
    out[game] = { error: (e as Error).message.slice(0, 160) };
    console.log(game.padEnd(14), "ERROR", (e as Error).message.slice(0, 160));
  } finally {
    await s.ctx.close();
  }
}
await closeBrowser();
if (arg("out")) writeFileSync(arg("out")!, JSON.stringify(out, null, 1));
