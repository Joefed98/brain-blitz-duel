/**
 * Speed audit (Dec 2026), report only: how long after the first tap the app can make a sound. A fresh phone opens
 * Home, taps the Games tab (the first tap, which unlocks audio and starts decoding the core group), then plays the
 * first game on the page. decodeAudioData is wrapped to time each file's decode; the report gives the time from the
 * first tap to the first decoded file, to half and to all of the core group, and to the first game's own sounds.
 *   bun scripts/audit-dec-2026/speed-first-sound.ts [--runs=5]
 */
import { closeBrowser, median, newSession, ORIGIN, PHONE_M, sleep, worst, type Net } from "./speed-lib";

const runs = Number(process.argv.find((a) => a.startsWith("--runs="))?.slice(7) ?? 5);
const INIT = `(() => {
  const S = (window.__snd = { t0: 0, done: [], bytes: 0 });
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  const dec = C.prototype.decodeAudioData;
  C.prototype.decodeAudioData = function (buf, ok, err) {
    return dec.call(this, buf, ok, err).then((b) => { S.done.push(performance.now()); S.bytes += b.length * b.numberOfChannels * 4; return b; });
  };
  addEventListener("pointerdown", () => { if (!S.t0) S.t0 = performance.now(); }, { capture: true });
})()`;
for (const [cpu, net] of [[1, "fast"], [4, "fast"], [4, "3g"]] as [number, Net][]) {
  const first: number[] = [], half: number[] = [], all: number[] = [], files: number[] = [], game: number[] = [];
  for (let r = 0; r < runs; r++) {
    const s = await newSession({ device: PHONE_M, cpu, net, init: INIT });
    try {
      await s.page.goto(`${ORIGIN}/`, { timeout: 120_000 });
      await sleep(3000);
      await s.page.locator('[data-tab="practice"], a[href="/practice"]').first().click();
      await sleep(15_000);
      const a = await s.page.evaluate(() => (window as unknown as { __snd: { t0: number; done: number[] } }).__snd);
      const d = a.done.map((x) => x - a.t0).sort((x, y) => x - y);
      if (d.length) {
        first.push(Math.round(d[0]!)); half.push(Math.round(d[Math.floor(d.length / 2)]!)); all.push(Math.round(d[d.length - 1]!)); files.push(d.length);
      }
      const before = a.done.length;
      const t = await s.page.evaluate(() => performance.now());
      await s.page.goto(`${ORIGIN}/practice?page=tilt`).catch(() => undefined);
      void before; void t;
      const t1 = await s.page.evaluate(() => performance.now());
      await s.page.locator("button[data-game-page-play]").click({ timeout: 60_000 });
      await sleep(12_000);
      const b = await s.page.evaluate(() => (window as unknown as { __snd: { done: number[] } }).__snd.done);
      if (b.length) game.push(Math.round(Math.max(...b) - t1));
    } catch (e) {
      console.log(`run ${r}: ${(e as Error).message.split("\n")[0]!.slice(0, 120)}`);
    } finally {
      await s.ctx.close();
    }
  }
  console.log(`${cpu}x ${net.padEnd(4)} first tap → first sound ready ${median(first)}/${first.length ? worst(first) : "-"} ms | half the core ${median(half)}/${half.length ? worst(half) : "-"} | all ${median(all)}/${all.length ? worst(all) : "-"} (${median(files)} files) | Tilt page → its sounds decoded ${median(game)}/${game.length ? worst(game) : "-"} ms`);
}
await closeBrowser();
