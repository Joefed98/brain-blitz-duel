/**
 * Times the server's own grade on V8, the engine Cloudflare Workers run (docs/build-dec-2026/server-cost-size.md).
 * Run it in node, never bun, on a machine doing nothing else, after `bun run build`:
 *
 *   node --expose-gc --max-semi-space-size=1024 scripts/server-cost/measure.mjs <out.json> <cases.json…>
 *   node --expose-gc --max-semi-space-size=1024 scripts/server-cost/measure.mjs --cold=<type>/<level>/<deal>/<kind> <out.json> <cases.json…>
 *
 * Every case goes through the BUILT gradeRoomAnswer (.output/server/_ssr), the function a room's submit calls.
 *   first  the first grade of that case; warm: the median of the later ones; alloc: MB allocated by one grade (the
 *          young generation is made big enough that nothing is collected during it); held: MB the result keeps.
 * --cold grades one case once in a fresh process, the way a new isolate meets it.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const cold = args.find((a) => a.startsWith("--cold="))?.slice(7);
const [out, ...files] = args.filter((a) => !a.startsWith("--"));
const dir = process.env.SERVER_COST_DIR ?? join(import.meta.dirname, "../../.output/server/_ssr");
const file = readdirSync(dir).find((f) => /^roomGrade\.server-.*\.mjs$/.test(f));
const mb = (n) => Math.round((n / 1048576) * 100) / 100;
const heap = () => process.memoryUsage().heapUsed;
// A run sent without its checkpoints is graded all the same and logged as a desync: the logging is not the cost here.
const say = console.log;
console.warn = console.error = console.log = console.info = () => {};

globalThis.gc();
const h0 = heap();
const t0 = performance.now();
const { gradeRoomAnswer } = await import(pathToFileURL(join(dir, file)).href);
const loadMs = performance.now() - t0;
globalThis.gc();
const load = { loadMs: Math.round(loadMs), loadHeldMb: mb(heap() - h0) };

let cases = files.flatMap((f) => JSON.parse(readFileSync(f, "utf8")));
const name = (c) => [c.type, c.level, c.deal, c.kind].join("/");
if (cold) cases = cases.filter((c) => name(c) === cold).slice(0, 1);

const NOW = 1_800_000_000_000;
const grade = (c) => {
  const limit = c.puzzle.timeLimitMs ?? 60_000;
  return gradeRoomAnswer(c.puzzle, { phase: "playing", phaseStartedAt: new Date(NOW - limit - 5000).toISOString(), nowMs: NOW }, c.answer, c.msRemaining ?? 0, c.extra);
};

const rows = [];
for (const c of cases) {
  let r, first, alloc, held;
  try {
    globalThis.gc();
    const before = heap();
    const a = performance.now();
    r = grade(c);
    first = performance.now() - a;
    alloc = mb(heap() - before);
    globalThis.gc();
    held = mb(heap() - before);
  } catch (e) {
    rows.push({ name: name(c), error: String(e).slice(0, 200) });
    continue;
  }
  const times = [];
  const from = performance.now();
  // A grade that took under 3 ms the first time, before V8 warmed to it, needs no repeats to rank.
  while (!cold && first >= 3 && times.length < 7 && (times.length < 2 || performance.now() - from < 150)) {
    const a = performance.now();
    grade(c);
    times.push(performance.now() - a);
  }
  times.sort((x, y) => x - y);
  const g = r.graded;
  rows.push({
    name: name(c), type: c.type, category: c.category, level: c.level, kind: c.kind, inputs: c.inputs ?? null,
    ticks: c.ticks ?? null, runTicks: c.runTicks ?? null, over: c.over ?? null, simScore: c.score ?? null, score: g?.score ?? null,
    replayTicks: g?.extra?.arcadeDiag?.replayEndTick ?? g?.arcadeDiag?.replayEndTick ?? null,
    clamped: g?.extra?.arcadeDiag?.clamped ?? g?.arcadeDiag?.clamped ?? null,
    answerKb: Math.round(c.answer.length / 102.4) / 10,
    first: +first.toFixed(2), warm: +(times[times.length >> 1] ?? first).toFixed(2), alloc, held,
  });
}
if (cold) {
  const u = process.resourceUsage();
  say(JSON.stringify({ ...rows[0], ...load, rssMb: Math.round(u.maxRSS / 1024) }));
} else {
  writeFileSync(out, JSON.stringify({ node: process.version, ...load, rows }));
  say(`${rows.length} rows, ${rows.filter((r) => r.error).length} errors, load ${JSON.stringify(load)}`);
}
