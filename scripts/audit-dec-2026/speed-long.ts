/**
 * Speed audit (Dec 2026), report only: a long session without reloading. A fresh guest starts 30 practice rounds
 * across 15 games (each from its own page, in-app navigation only), plays each for 8 s (taps in the middle of the
 * board), leaves it with Back, then visits every tab. After every round, with a forced garbage collection first:
 * JS heap, DOM nodes, event listeners (CDP Memory.getDOMCounters), canvases in the page, live intervals (a
 * counting wrapper), and the audio decoded so far (decodeAudioData wrapped: frames × channels × 4 bytes held).
 * Play → playable is timed for each round.
 *   bun scripts/audit-dec-2026/speed-long.ts [--cpu=1]
 */
import { closeBrowser, newSession, ORIGIN, PHONE_M, sleep } from "./speed-lib";

const cpu = Number(process.argv.find((a) => a.startsWith("--cpu="))?.slice(6) ?? 1);
const GAMES = ["orbit", "unblock", "wordsmith", "beat", "flow", "snake", "tilegrid", "pinball", "sudoku", "swing", "reaction", "matchup", "freecell", "curling", "pipes"];
const INIT = `(() => {
  const L = (window.__long = { intervals: new Set(), decodedBytes: 0, decodes: 0, contexts: 0 });
  const si = window.setInterval.bind(window), ci = window.clearInterval.bind(window);
  window.setInterval = (...a) => { const id = si(...a); L.intervals.add(id); return id; };
  window.clearInterval = (id) => { L.intervals.delete(id); return ci(id); };
  const AC = window.AudioContext;
  if (AC) {
    window.AudioContext = function (...a) { L.contexts++; return new AC(...a); };
    window.AudioContext.prototype = AC.prototype;
    const dec = AC.prototype.decodeAudioData;
    AC.prototype.decodeAudioData = function (buf, ok, err) {
      return dec.call(this, buf, ok, err).then((b) => { L.decodes++; L.decodedBytes += b.length * b.numberOfChannels * 4; return b; });
    };
  }
  localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: Date.now(), version: 1}));
})();`;
const s = await newSession({ device: PHONE_M, cpu, init: INIT });
await s.cdp.send("HeapProfiler.enable");
const nav = (to: string) =>
  s.page.evaluate((t) => {
    const [path, query] = t.split("?");
    const search = Object.fromEntries(new URLSearchParams(query ?? ""));
    return (self as unknown as { __TSR_ROUTER__: { navigate: (o: { to: string; search: unknown }) => Promise<unknown> } }).__TSR_ROUTER__.navigate({ to: path!, search });
  }, to);
const ROUNDS = Number(process.argv.find((a) => a.startsWith("--rounds="))?.slice(9) ?? 30);
async function measure(label: string, startMs: number | null) {
  await s.cdp.send("HeapProfiler.collectGarbage");
  await sleep(300);
  const heap = (await s.cdp.send("Runtime.getHeapUsage")) as { usedSize: number };
  const dom = (await s.cdp.send("Memory.getDOMCounters")) as { nodes: number; jsEventListeners: number; documents: number };
  const p = await s.page.evaluate(() => {
    const L = (window as unknown as { __long: { intervals: Set<number>; decodedBytes: number; decodes: number; contexts: number } }).__long;
    return { canvases: document.querySelectorAll("canvas").length, intervals: L.intervals.size, decodedMB: +(L.decodedBytes / 1048576).toFixed(1), decodes: L.decodes, contexts: L.contexts };
  });
  console.log(`${label.padEnd(26)} start ${startMs ?? "-"} ms | heap ${(heap.usedSize / 1048576).toFixed(1)} MB | nodes ${dom.nodes} | listeners ${dom.jsEventListeners} | documents ${dom.documents} | canvases ${p.canvases} | intervals ${p.intervals} | audio decoded ${p.decodedMB} MB (${p.decodes} files, ${p.contexts} contexts)`);
}
await s.page.goto(`${ORIGIN}/practice`);
await sleep(5000);
await measure("before any round", null);
for (let i = 0; i < ROUNDS; i++) {
  const game = GAMES[i % GAMES.length]!;
  try {
    await nav(`/practice?page=${game}`);
    const play = s.page.locator("button[data-game-page-play]").first();
    await play.waitFor({ timeout: 20_000 });
    await sleep(800);
    const t0 = await s.page.evaluate(() => performance.now());
    await play.click();
    await s.page.locator("[data-game-stage]").waitFor({ timeout: 30_000 });
    const t1 = await s.page.evaluate(() => performance.now());
    const box = await s.page.locator("[data-game-stage]").boundingBox();
    for (let k = 0; k < 8 && box; k++) { await s.page.mouse.click(box.x + box.width * (0.3 + 0.05 * k), box.y + box.height * 0.5); await sleep(900); }
    // Play the round out (Back during a practice round leaves it running), then the reveal's own Back to the list.
    await s.page.locator("[data-practice-reveal-actions]").waitFor({ timeout: 180_000 });
    await sleep(2000);
    await s.page.locator("[data-practice-reveal-actions] button").filter({ hasText: /back/i }).first().click();
    await sleep(1500);
    await measure(`round ${i + 1} (${game})`, Math.round(t1 - t0));
  } catch (e) {
    console.log(`round ${i + 1} (${game}): ${(e as Error).message.split("\n")[0]!.slice(0, 120)}`);
  }
}
for (const to of ["/", "/practice", "/tournaments", "/profile", "/leaderboards", "/challenges", "/settings", "/"]) { await nav(to); await sleep(2500); }
await measure("after every tab", null);
await closeBrowser();
