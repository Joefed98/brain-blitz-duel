/**
 * Speed audit (Dec 2026), report only: page switches. A fresh guest opens Home, waits for it to settle, then
 * walks a fixed route of real taps (tab bar, tiles, buttons), twice (pass 1: each page's first visit this
 * session; pass 2: again). Router navigation (self.__TSR_ROUTER__) only where the page has no link to tap.
 * For each step: tap → first DOM change, tap → content settled (the last change before 600 ms of quiet), what
 * showed in between, the server calls and code chunks it waited on, and the longest main-thread task.
 *   bun scripts/audit-dec-2026/speed-switch.ts [--profile=…] [--runs=5] [--out=<json>]
 */
import { writeFileSync } from "node:fs";
import type { Page } from "playwright";
import { closeBrowser, DESKTOP, kb, median, newSession, ORIGIN, PHONE_M, settledAt, sleep, speedState, worst, type Device, type Net } from "./speed-lib";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const RUNS = Number(arg("runs") ?? 5);
const PROFILES: Record<string, { device: Device; cpu: number; net: Net }> = {
  "390@3 normal fast": { device: PHONE_M, cpu: 1, net: "fast" },
  "390@3 4x fast": { device: PHONE_M, cpu: 4, net: "fast" },
  "390@3 4x 3G": { device: PHONE_M, cpu: 4, net: "3g" },
  "1440 normal fast": { device: DESKTOP, cpu: 1, net: "fast" },
};
const want = arg("profiles")?.split(",");

const tab = (name: string) => async (p: Page) => p.getByRole("link", { name, exact: true }).first().click();
const nav = (to: string) => async (p: Page) => p.evaluate((t) => (self as unknown as { __TSR_ROUTER__: { navigate: (o: { to: string }) => unknown } }).__TSR_ROUTER__.navigate({ to: t }), to);
const click = (sel: string) => async (p: Page) => p.locator(sel).first().click();
const btn = (name: RegExp) => async (p: Page) => p.getByRole("button", { name }).first().click();
const back = async (p: Page) => p.goBack({ waitUntil: "commit" });

const STEPS: [string, (p: Page) => Promise<unknown>][] = [
  ["Home → Games (tab)", tab("Games")],
  ["Games → a game's page (tile)", click("[data-practice-game='unblock'] button, button[data-practice-game='unblock'], [data-practice-game='unblock']")],
  ["game page → Games (Back)", back],
  ["Games → Compete (tab)", tab("Compete")],
  ["Compete → Leaderboards", nav("/leaderboards")],
  ["Leaderboards → You (tab)", tab("You")],
  ["You → Settings", btn(/^Settings$/)],
  ["Settings → Home (tab)", nav("/")],
  ["Home → Daily", btn(/Play: Daily Puzzle/)],
  ["Daily → Home (Back)", back],
  ["Home → Challenges", nav("/challenges")],
  ["Challenges → Friends", nav("/friends")],
  ["Friends → Customise", nav("/customise")],
  ["Customise → Shop", nav("/shop")],
  ["Shop → More", nav("/more")],
  ["More → Profile", nav("/profile")],
  ["Profile → Home (tab)", tab("Home")],
  ["Home → You (tab)", tab("You")],
  ["You → Games (tab)", tab("Games")],
  ["Games → Home (tab)", tab("Home")],
];

interface Step { name: string; pass: number; firstChange: number | null; settled: number | null; url: string; skeleton: boolean; spinner: boolean; serverFns: number[]; chunksKB: number; chunks: number; imgs: number; longest: number; error?: string }

const all: Record<string, Step[]> = {};
for (const [pname, prof] of Object.entries(PROFILES)) {
  if (want && !want.includes(pname)) continue;
  const rows: Step[] = [];
  for (let r = 0; r < RUNS; r++) {
    const s = await newSession({ device: prof.device, cpu: prof.cpu, net: prof.net, init: "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: Date.now(), version: 1}))" });
    try {
      await s.page.goto(`${ORIGIN}/`, { timeout: 90_000 });
      await sleep(prof.net === "fast" ? 4000 : 10_000);
      for (let pass = 1; pass <= 2; pass++) {
        for (const [name, act] of STEPS) {
          const before = await speedState(s.page);
          void before;
          s.resetBytes();
          await s.page.evaluate(() => {
            const S = (window as unknown as { __speed: { skeletonSeen: boolean; spinnerSeen: boolean } }).__speed;
            S.skeletonSeen = false;
            S.spinnerSeen = false;
          });
          const tap = await s.page.evaluate(() => performance.now());
          let error: string | undefined;
          try {
            await act(s.page);
          } catch (e) {
            error = (e as Error).message.split("\n")[0]!.slice(0, 100);
          }
          // Wait for 600 ms of quiet (or 10 s).
          const t0 = Date.now();
          for (;;) {
            await sleep(150);
            const st = await speedState(s.page).catch(() => null);
            if (!st) continue;
            const now = await s.page.evaluate(() => performance.now());
            const last = st.muts.length ? st.muts[st.muts.length - 1]! : 0;
            if (now - Math.max(last, tap) > 900 || Date.now() - t0 > 12_000) break;
          }
          const st = await speedState(s.page);
          const log = s.requestsLog;
          const row: Step = {
            name,
            pass,
            firstChange: (() => { const m = st.muts.find((x) => x > tap); return m == null ? null : Math.round(m - tap); })(),
            settled: (() => { const m = settledAt(st.muts, tap, 600); return m == null ? null : Math.round(m - tap); })(),
            url: new URL(s.page.url()).pathname + new URL(s.page.url()).search,
            skeleton: st.skeletonSeen,
            spinner: st.spinnerSeen,
            serverFns: log.filter((x) => x.url.includes("/_serverFn") || x.url.includes("/rest/v1")).map((x) => Math.round((x.end - x.start) * 1000)),
            chunksKB: kb(log.filter((x) => /\.(js|css)$/.test(x.url)).reduce((a, x) => a + x.size, 0)),
            chunks: log.filter((x) => /\.(js|css)$/.test(x.url)).length,
            imgs: log.filter((x) => /\.(webp|png|svg|jpg)/.test(x.url)).length,
            longest: Math.max(0, ...st.longTasks.filter(([at]) => at >= tap).map(([, d]) => d)),
            ...(error ? { error } : {}),
          };
          rows.push(row);
        }
      }
    } catch (e) {
      console.log(`${pname} run ${r}: ${(e as Error).message.slice(0, 160)}`);
    } finally {
      await s.ctx.close();
    }
  }
  all[pname] = rows;
  console.log(`\n== ${pname}`);
  for (const pass of [1, 2])
    for (const [name] of STEPS) {
      const xs = rows.filter((x) => x.name === name && x.pass === pass);
      if (!xs.length) continue;
      const f = (k: "firstChange" | "settled" | "longest" | "chunksKB") => `${median(xs.map((x) => Number(x[k] ?? NaN)))}/${worst(xs.map((x) => Number(x[k] ?? NaN)))}`;
      const fns = xs.flatMap((x) => x.serverFns);
      console.log(`p${pass} ${name.padEnd(32)} first ${f("firstChange").padEnd(10)} settled ${f("settled").padEnd(11)} chunks ${f("chunksKB").padEnd(9)}KB fns ${(fns.length / xs.length).toFixed(1)} (max ${fns.length ? Math.max(...fns) : 0}ms) LT ${f("longest").padEnd(8)} skel ${xs.filter((x) => x.skeleton).length} spin ${xs.filter((x) => x.spinner).length} ${xs[0]!.url}${xs.some((x) => x.error) ? ` ERR ${xs.find((x) => x.error)!.error}` : ""}`);
    }
}
await closeBrowser();
if (arg("out")) writeFileSync(arg("out")!, JSON.stringify(all, null, 1));
