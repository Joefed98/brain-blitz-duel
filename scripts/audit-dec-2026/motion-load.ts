/**
 * Motion audit (Dec 2026), section 3 (loading into content), report only. Needs motion-env.ts running.
 * Each page is opened once cold-ish (a full load after one warm visit) and once by an in-app tab tap; frames from the
 * start, layout shifts (buffered), images that arrive after first paint, font swaps.
 *   bun scripts/audit-dec-2026/motion-load.ts [--cpu=4] [--strips]
 */
import { filmstrip, open, ORIGIN, pixelTimeline, settle, writeJson, type Frame } from "./motion-lib";

const arg = (k: string, d?: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d;
const cpu = Number(arg("cpu", "1"));
const strips = process.argv.includes("--strips");
const PAGES = ["/", "/practice", "/tournaments", "/profile", "/practice?page=reaction", "/practice?page=tilegrid", "/leaderboards", "/daily", "/challenges", "/settings"];
const o = await open({ cpu });
const out: unknown[] = [];
for (const p of PAGES) {
  await o.page.goto(ORIGIN + p);
  await settle(o.page, 800);
}
for (const p of PAGES) {
  const frames: Frame[] = [];
  const handler = (e: { data: string; metadata: { timestamp?: number }; sessionId: number }) => {
    frames.push({ t: (e.metadata.timestamp ?? 0) * 1000, data: Buffer.from(e.data, "base64") });
    o.cdp.send("Page.screencastFrameAck", { sessionId: e.sessionId }).catch(() => {});
  };
  await o.page.goto("about:blank");
  o.cdp.on("Page.screencastFrame", handler);
  await o.cdp.send("Page.startScreencast", { format: "jpeg", quality: 80, maxWidth: 780, maxHeight: 1688, everyNthFrame: 1 });
  const t0 = Date.now();
  await o.page.goto(ORIGIN + p, { waitUntil: "commit" });
  await o.page.waitForTimeout(cpu > 1 ? 7000 : 3500);
  await o.cdp.send("Page.stopScreencast");
  o.cdp.off("Page.screencastFrame", handler);
  const info = await o.page.evaluate(async () => {
    const shifts: { t: number; v: number; src: string[] }[] = [];
    await new Promise<void>((res) => {
      try {
        new PerformanceObserver((l) => {
          for (const e of l.getEntries() as any[]) shifts.push({ t: Math.round(e.startTime), v: Math.round(e.value * 1000) / 1000, src: (e.sources || []).map((s: any) => (window as any).__ml.desc(s.node).slice(0, 90)).slice(0, 3) });
        }).observe({ type: "layout-shift", buffered: true });
      } catch {}
      setTimeout(res, 50);
    });
    const fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0;
    const imgs = (performance.getEntriesByType("resource") as PerformanceResourceTiming[])
      .filter((r) => /\.(webp|png|jpg|svg)(\?|$)/.test(r.name) && r.responseEnd > fcp + 50)
      .map((r) => ({ img: r.name.replace(location.origin, "").slice(0, 60), at: Math.round(r.responseEnd) }))
      .slice(0, 12);
    const fonts = (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).filter((r) => /\.woff2?|fonts\.g/.test(r.name)).map((r) => ({ f: r.name.split("/").pop()!.slice(0, 40), at: Math.round(r.responseEnd) }));
    const skel = document.querySelectorAll('[data-jz="skeleton"]').length;
    return { fcp: Math.round(fcp), shifts, imgs, fonts, skeletonsLeft: skel };
  });
  const rel = frames.map((f) => ({ t: f.t - t0, data: f.data }));
  const px = await pixelTimeline([{ t: -1, data: rel[0]?.data ?? Buffer.alloc(0) }, ...rel].filter((f) => f.data.length));
  const r = { page: p, cpu, firstChange: px.firstChange, lastChange: px.lastChange, flashes: px.flashes, ...info, cls: Math.round(info.shifts.reduce((s, x) => s + x.v, 0) * 1000) / 1000 };
  console.log(JSON.stringify(r));
  out.push(r);
  if (strips && rel.length) {
    const end = Math.min((px.lastChange ?? 2000) + 100, cpu > 1 ? 7000 : 3500);
    const start = Math.max(0, (px.firstChange ?? 0) - 50);
    const times = Array.from({ length: 8 }, (_, i) => Math.round(start + ((end - start) * i) / 7));
    await filmstrip(`.shots/motion/load/${cpu}x-${p.replace(/[^a-z0-9]+/gi, "-")}.webp`, `Full load ${p} (${cpu}x)`, rel, times, { width: 150 });
  }
}
writeJson(`.shots/motion/load-${cpu}x.json`, out);
await o.close();
