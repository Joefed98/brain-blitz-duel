/**
 * Speed audit (Dec 2026), report only: a stranger's first open and second open of each entry page.
 *   bun scripts/audit-dec-2026/speed-first-open.ts [--runs=5] [--out=<json>] [--profiles=a,b] [--pages=home,games]
 * Needs speed-env.ts running. Times are ms from navigation start (performance.now()).
 */
import { writeFileSync } from "node:fs";
import { closeBrowser, DESKTOP, kb, median, newSession, ORIGIN, PHONE_M, PHONE_S, settledAt, sleep, speedState, worst, type Device, type Net } from "./speed-lib";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const RUNS = Number(arg("runs") ?? 5);
const PROFILES: Record<string, { device: Device; cpu: number; net: Net }> = {
  "390@3 normal fast": { device: PHONE_M, cpu: 1, net: "fast" },
  "375@2 4x fast": { device: PHONE_S, cpu: 4, net: "fast" },
  "390@3 4x 3G": { device: PHONE_M, cpu: 4, net: "3g" },
  "375@2 6x poor": { device: PHONE_S, cpu: 6, net: "poor" },
  "1440 normal fast": { device: DESKTOP, cpu: 1, net: "fast" },
};
const ROOM = arg("room") ?? "";
const PAGES: Record<string, string> = {
  home: "/",
  games: "/practice",
  gamePage: "/practice?page=unblock",
  daily: "/daily?ref=daily",
  roomLink: `/duel/${ROOM || "ABCD"}?ref=share`,
};
const want = arg("profiles")?.split(",");
const wantPages = arg("pages")?.split(",");

interface Load {
  transferKB: number;
  requests: number;
  fcp: number | null;
  lcp: number | null;
  hydrated: number | null;
  settled: number | null;
  cls: number;
  longTaskMs: number;
  longestTask: number;
  skeleton: boolean;
  spinner: boolean;
  shifts: unknown;
  js: number;
  css: number;
  img: number;
  font: number;
  media: number;
  fetch: number;
}

async function measure(page: import("playwright").Page, bytes: () => { requests: number; transfer: number; byType: Record<string, number> }, cap: number): Promise<Load> {
  const t0 = Date.now();
  // Wait for content to settle: 1.5 s without a DOM change after hydration, or the cap.
  for (;;) {
    await sleep(300);
    const s = await speedState(page).catch(() => null);
    if (!s) continue;
    const last = s.muts.length ? s.muts[s.muts.length - 1]! : 0;
    const now = await page.evaluate(() => performance.now());
    if (s.hydratedAt != null && now - last > 1500 && now > 2000) break;
    if (Date.now() - t0 > cap) break;
  }
  const s = await speedState(page);
  const b = bytes();
  return {
    transferKB: kb(b.transfer),
    requests: b.requests,
    fcp: s.fcp && Math.round(s.fcp),
    lcp: s.lcp && Math.round(s.lcp),
    hydrated: s.hydratedAt,
    settled: settledAt(s.muts, 0, 1000),
    cls: +s.cls.toFixed(3),
    longTaskMs: s.longTasks.reduce((a, [, d]) => a + d, 0),
    longestTask: Math.max(0, ...s.longTasks.map(([, d]) => d)),
    skeleton: s.skeletonSeen,
    spinner: s.spinnerSeen,
    shifts: s.shifts.slice(0, 6),
    js: kb(b.byType.Script ?? 0),
    css: kb(b.byType.Stylesheet ?? 0),
    img: kb(b.byType.Image ?? 0),
    font: kb(b.byType.Font ?? 0),
    media: kb(b.byType.Media ?? 0),
    fetch: kb((b.byType.Fetch ?? 0) + (b.byType.XHR ?? 0)),
  };
}

const results: Record<string, Record<string, { first: Load[]; second: Load[] }>> = {};
for (const [pname, p] of Object.entries(PROFILES)) {
  if (want && !want.includes(pname)) continue;
  results[pname] = {};
  for (const [name, path] of Object.entries(PAGES)) {
    if (wantPages && !wantPages.includes(name)) continue;
    const runs = { first: [] as Load[], second: [] as Load[] };
    for (let i = 0; i < RUNS; i++) {
      const s = await newSession({ device: p.device, cpu: p.cpu, net: p.net });
      const cap = p.net === "poor" ? 60_000 : p.net === "3g" ? 30_000 : 15_000;
      try {
        await s.page.goto(`${ORIGIN}${path}`, { waitUntil: "commit", timeout: 90_000 });
        runs.first.push(await measure(s.page, s.bytes, cap));
        await sleep(1500);
        s.resetBytes();
        await s.page.goto(`${ORIGIN}${path}`, { waitUntil: "commit", timeout: 90_000 });
        runs.second.push(await measure(s.page, s.bytes, cap));
      } catch (e) {
        console.log(`  ${pname} ${name} run ${i}: ${(e as Error).message.slice(0, 120)}`);
      } finally {
        await s.ctx.close();
      }
    }
    results[pname]![name] = runs;
    const f = runs.first;
    const line = (xs: Load[], k: keyof Load) => `${median(xs.map((x) => Number(x[k])))}/${worst(xs.map((x) => Number(x[k])))}`;
    console.log(
      `${pname.padEnd(18)} ${name.padEnd(9)} first: ${line(f, "transferKB")}KB req ${line(f, "requests")} fcp ${line(f, "fcp")} hyd ${line(f, "hydrated")} settled ${line(f, "settled")} cls ${line(f, "cls")} LT ${line(f, "longTaskMs")} skel ${f.filter((x) => x.skeleton).length}/${f.length}` +
        ` | second: ${line(runs.second, "transferKB")}KB fcp ${line(runs.second, "fcp")} hyd ${line(runs.second, "hydrated")} settled ${line(runs.second, "settled")}`,
    );
  }
}
await closeBrowser();
if (arg("out")) writeFileSync(arg("out")!, JSON.stringify(results, null, 1));
