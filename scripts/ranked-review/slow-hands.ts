/**
 * bun scripts/ranked-review/slow-hands.ts <type> [--level=normal] [--deal=0] [--slow=5] : hands.ts with the page's clock and the fingers slowed alike (slow.ts), for a busy machine; real fingers (Chrome's own touch events) on the running game, and
 * what the sim recorded for each: nothing lost, nothing extra, how many ticks later. The gestures: hands/<type>.ts, default export
 * `async (h: Hand) => void`. Prints a line a gesture and saves them in the game's data file. Needs the dev server (look.ts).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { dealFor, save, type Level } from "./lib";
import { launch, openRound, tickNow } from "./look";
import { SLOW } from "./slow";

/** The stage's own refs, read through React: the newest sim state (an object with a tick) and the input log (an array of {t,k,…} or of tick numbers). */
const READ = () => {
  const out: any = { state: null, events: null, taps: null };
  for (const c of Array.from(document.querySelectorAll("[data-game-stage] canvas, [data-game-stage], [data-arcade-play]")) as any[]) {
    const key = Object.keys(c).find((k) => k.startsWith("__reactFiber$"));
    for (let f = key ? c[key] : null; f; f = f.return)
      for (let m = f.memoizedState; m && typeof m === "object" && "next" in m; m = m.next) {
        const look = (v: any, deep: number) => {
          if (!v || typeof v !== "object") return;
          if (Array.isArray(v)) { if (v.length && typeof v[0] === "object" && v[0] && "t" in v[0] && "k" in v[0] && (!out.events || v.length > out.events.length)) out.events = v; return; }
          if (typeof v.tick === "number" && Object.keys(v).length > 3 && (!out.state || v.tick > out.state.tick)) out.state = v;
          if (deep > 0) for (const k of ["current", "state", "events", "run", "log", "sim", "inputs", "taps"]) { if (k === "taps" && Array.isArray(v[k]) && typeof v[k][0] === "number") out.taps = v[k]; look(v[k], deep - 1); }
        };
        look(m.memoizedState, 3);
      }
    if (out.state && out.events) break;
  }
  return JSON.parse(JSON.stringify(out));
};
export interface Hand {
  /** Canvas box, page px. Gestures take fractions of it. */
  box: { x: number; y: number; w: number; h: number };
  read(): Promise<{ state: any; events: { t: number; k: number; a: number; b: number; c: number }[] | null; taps: number[] | null }>;
  tap(fx: number, fy: number, holdMs?: number): Promise<void>;
  /** A finger down at the first point, through the others over `ms`, then up (unless keep). */
  drag(points: [number, number][], ms: number, keep?: boolean): Promise<void>;
  up(): Promise<void>;
  /** Page px, any number of fingers (an empty list lifts them all). */
  fingers(kind: "touchStart" | "touchMove" | "touchEnd", points: { x: number; y: number; id: number }[]): Promise<void>;
  click(selector: string): Promise<void>;
  wait(ms: number): Promise<void>;
  /** Runs the gesture, then reports the inputs the sim recorded because of it and the ticks they took. `want` is how many there should be. */
  try(name: string, want: number | null, gesture: () => Promise<void>, settleMs?: number): Promise<{ events: any[]; before: any; after: any }>;
  note(line: string): void;
}
const slow = Number(process.argv.find((a) => a.startsWith("--slow="))?.slice(7) ?? 5);
const rest = (ms: number) => new Promise((f) => setTimeout(f, ms * slow));
if (import.meta.main && !process.env["RR_SLOT"]) {
  // Two browsers at a time, whoever asked (slot.sh).
  process.exit(await Bun.spawn([join(import.meta.dir, "slot.sh"), "browser", "2", "bun", import.meta.path, ...process.argv.slice(2)], { stdout: "inherit", stderr: "inherit" }).exited);
} else if (import.meta.main) {
  const args = process.argv.slice(2);
  const opt = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const type = args.find((a) => !a.startsWith("--"))!;
  const file = join(import.meta.dir, "hands", `${type}.ts`);
  const level = (opt("level") ?? "normal") as Level;
  const browser = await launch(), make = browser.newContext.bind(browser);
  (browser as any).newContext = async (o: any) => { const c = await make(o); await c.addInitScript(SLOW(slow)); return c; };
  const o = await openRound(browser, type, dealFor(type, level, Number(opt("deal") ?? 0)), level, [390, 844], 1);
  const { page, cdp } = o;
  await page.evaluate(() => { const w = window as any; w.__slowFrom = w.__slowNow(); });
  await page.getByRole("button", { name: /^Ready/ }).first().click();
  const canvas = page.locator("[data-game-stage] canvas.puzzle-board, [data-arcade-play] canvas, [data-game-stage] canvas").first();
  await canvas.waitFor();
  const t0 = Date.now();
  while ((await tickNow(page)) < 5 && Date.now() - t0 < 120_000) await rest(10);
  const b = (await canvas.boundingBox())!;
  const lines: string[] = [];
  const send = (kind: string, pts: any[]) => cdp.send("Input.dispatchTouchEvent", { type: kind as never, touchPoints: pts });
  const px = ([fx, fy]: [number, number]) => ({ x: b.x + fx * b.width, y: b.y + fy * b.height, id: 1 });
  const h: Hand = {
    box: { x: b.x, y: b.y, w: b.width, h: b.height },
    read: () => page.evaluate(READ),
    tap: async (x, y, hold = 50) => { await send("touchStart", [px([x, y])]); await rest(hold); await send("touchEnd", []); },
    drag: async (pts, ms, keep) => {
      await send("touchStart", [px(pts[0]!)]);
      const steps = Math.max(1, Math.round(ms / 16));
      for (let i = 1; i <= steps; i++) {
        const at = (i / steps) * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(at)), u = at - j;
        await send("touchMove", [px([pts[j]![0] + (pts[j + 1]![0] - pts[j]![0]) * u, pts[j]![1] + (pts[j + 1]![1] - pts[j]![1]) * u])]);
        await rest(14);
      }
      if (!keep) await send("touchEnd", []);
    },
    up: () => send("touchEnd", []).then(() => undefined),
    fingers: (kind, pts) => send(kind, pts).then(() => undefined),
    click: (s) => page.locator(s).first().tap(),
    wait: async (ms) => void (await rest(ms)),
    try: async (name, want, gesture, settle = 250) => {
      const r0 = await page.evaluate(READ), t = await tickNow(page);
      await gesture();
      await rest(settle);
      const r1 = await page.evaluate(READ);
      const fresh = (r1.events ?? []).filter((e: any) => e.t > t && !(r0.events ?? []).some((q: any) => q.t === e.t));
      const taps = (r1.taps ?? []).filter((x: number) => x > t);
      const list = fresh.length ? fresh : taps.map((x: number) => ({ t: x }));
      const late = list.length ? list[0].t - t : null;
      const line = `${name}: ${list.length} recorded${want === null ? "" : ` (wanted ${want}${list.length === want ? "" : ", DIFFERENT"})`}${late === null ? "" : `, first ${late} ticks after the finger`}${fresh.length ? `; ${fresh.slice(0, 3).map((e: any) => `k${e.k} a${e.a} b${e.b}`).join(" | ")}` : ""}`;
      lines.push(line);
      console.log(line);
      return { events: list, before: r0.state, after: r1.state };
    },
    note: (l) => { lines.push(l); console.log(l); },
  };
  const first = await h.read();
  console.log(`${type} ${level}: canvas ${Math.round(b.width)}x${Math.round(b.height)} at ${Math.round(b.x)},${Math.round(b.y)}; state ${first.state ? Object.keys(first.state).slice(0, 14).join(",") : "not found"}; log ${first.events ? "events" : first.taps ? "taps" : "none yet"}`);
  if (existsSync(file)) await (await import(file)).default(h);
  if (o.faults.length) lines.push(...o.faults);
  if (!args.includes("--nosave")) save(type, "hands", lines);
  await browser.close();
  process.exit(0);
}
