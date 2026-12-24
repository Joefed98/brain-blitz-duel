/** Script, style and layout time a frame on the main thread with the CPU slowed 6x: bun cost.ts <out.json>. Drawing on the GPU isn't in it. */
import { existsSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { startMomentServer } from "./server";
const srv = await startMomentServer("node_modules/.vite-moments-film1"),
  b = await chromium.launch({
    executablePath: ["/opt/pw-browsers/chromium"].find(existsSync)!,
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
    ],
  });
const D = {
    start: "AB",
    prepare: "ABC",
    title: "ABC",
    final: "ABC",
    hand: "ABC",
    lead: "AB",
    seal: "AB",
    found: "AB",
    rank: "AB",
  },
  out: Record<string, { median: number; p95: number }> = {};
const jobs = Object.entries(D).flatMap(([m, ds]) =>
  [...ds].flatMap((d) => [
    `${m}-${d}`,
    ...(["prepare", "seal"].includes(m) ? [`${m}-${d}&n=16`] : []),
  ]),
);
for (const j of jobs) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto(
    `${srv.origin}/scene.html?scene=${j}${j.startsWith("final") ? "&r=6" : ""}&rig=0.25`,
  );
  await p.waitForFunction("window.done", null, { timeout: 60_000 });
  const c = await p.context().newCDPSession(p);
  await c.send("Emulation.setCPUThrottlingRate", { rate: 6 });
  const ts = (await p.evaluate(async () => {
    const w = window as never as { info: { ms: number }; seek(t: number): void },
      r: number[] = [];
    for (let i = 0; i < 48; i++) {
      await new Promise(requestAnimationFrame);
      const a = performance.now();
      w.seek((w.info.ms * i) / 48);
      void document.body.offsetHeight;
      r.push(performance.now() - a);
    }
    return r;
  })) as number[];
  ts.sort((x, y) => x - y);
  out[j.replace("&n=", "-")] = { median: +ts[24]!.toFixed(1), p95: +ts[45]!.toFixed(1) };
  await p.close();
}
writeFileSync(process.argv[2]!, JSON.stringify(out));
console.log(
  Object.entries(out)
    .map(([k, v]) => `${k} ${v.median}/${v.p95}`)
    .join("  "),
);
await b.close();
await srv.close();
process.exit(0);
