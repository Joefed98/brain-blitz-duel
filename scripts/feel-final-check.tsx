/**
 * feel-final-check (lane C, Joe 30 Nov 2026): the final round's ambience, embers and spotlight
 * (lib/feel/finalRound.ts, components/fx/FinalRoundAmbience.tsx). Presentation only; happy-dom, React, a recording canvas.
 *
 *  1. The signal: lane B's `setFinalRound({ mode, game })`; rooms and the Daily show it, practice never (ignored), null
 *     ends it.
 *  2. Where: in the markup only during a live final round (live.ts): never in an intro demo, a replay or a reveal, and
 *     gone when the round ends; pointer-events none, under the shared edge.
 *  3. The embers' rules (FEEL_TIMINGS.finalRound; Joe's review of #541, 30 Nov 2026: more present): at most 14 at once
 *     (8 with reduced effects), a new one every 0.3–0.6 s (never a shower, well inside the particle budget), fine and
 *     varied (size and speed), each fading in and then gently out, rising from the bottom edge through the lower third;
 *     on a board that fills the screen (Gemstone) only beside it and in the strip under it, never over it.
 *  4. Drawn: over a second of frames, never inside the header or the game's own scoreboard rows, never more than the cap.
 *  5. Reduced motion: a few still, faint glints drawn once, no loop.
 *  6. The spotlight: clearly visible: the surround falls away, deepening to the corners, then it cuts out every play area
 *     (`[data-game-arena]`) and the header: no play element is ever darkened; painted once per size, not per frame.
 *
 *   bun scripts/feel-final-check.tsx
 */
import { Window } from "happy-dom";
import { readFileSync } from "node:fs";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}

const win = new Window({ url: "https://joulz.uk/" });
for (const key of ["window", "document", "navigator", "HTMLElement", "HTMLCanvasElement", "Element", "Node", "Event", "CustomEvent", "localStorage", "sessionStorage", "location", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame"] as const) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !["HTMLElement", "HTMLCanvasElement", "Element", "Node", "Event", "CustomEvent"].includes(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
for (const key of Object.getOwnPropertyNames(win)) {
  if (!/^(HTML|SVG|Mutation|Resize|Text|Comment|Document|Custom|Node|Event)/.test(key) || key in globalThis) continue;
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: (win as unknown as Record<string, unknown>)[key] });
}
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let reduced = false;
const matchMedia = (q: string) => ({ matches: q.includes("prefers-reduced-motion") ? reduced : false, media: q, addEventListener() {}, removeEventListener() {} });
Object.defineProperty(win, "matchMedia", { configurable: true, writable: true, value: matchMedia });
Object.defineProperty(globalThis, "matchMedia", { configurable: true, writable: true, value: matchMedia });
// A browser's frame clock (happy-dom runs requestAnimationFrame on setImmediate, which a frame loop spins without end).
const raf = (cb: FrameRequestCallback) => setTimeout(() => cb(performance.now()), 16) as unknown as number;
const caf = (id: number) => clearTimeout(id);
for (const target of [win as unknown as Record<string, unknown>, globalThis as unknown as Record<string, unknown>]) {
  Object.defineProperty(target, "requestAnimationFrame", { configurable: true, writable: true, value: raf });
  Object.defineProperty(target, "cancelAnimationFrame", { configurable: true, writable: true, value: caf });
}
Object.defineProperty(win, "innerWidth", { configurable: true, writable: true, value: 375 });
Object.defineProperty(win, "innerHeight", { configurable: true, writable: true, value: 667 });

// The page: a header, a stage with its play area (an arcade world) and Gemstone-like scoreboard rows inside it.
const BOXES: Record<string, { x: number; y: number; w: number; h: number }> = {
  header: { x: 0, y: 0, w: 375, h: 60 },
  stage: { x: 0, y: 60, w: 375, h: 607 },
  arena: { x: 20, y: 64, w: 335, h: 560 },
};
Object.defineProperty((win as unknown as { HTMLElement: { prototype: object } }).HTMLElement.prototype, "getBoundingClientRect", {
  configurable: true,
  writable: true,
  value(this: HTMLElement) {
    const b = BOXES[this.dataset["box"] ?? ""] ?? { x: 0, y: 0, w: 0, h: 0 };
    return { left: b.x, top: b.y, width: b.w, height: b.h, right: b.x + b.w, bottom: b.y + b.h, x: b.x, y: b.y };
  },
});

// A recording 2D context.
type Call = { op: string; args: unknown[]; alpha: number; comp: string };
const calls: Call[] = [];
function recorder(): unknown {
  const state = { globalAlpha: 1, globalCompositeOperation: "source-over", fillStyle: "", strokeStyle: "", lineWidth: 1, lineCap: "", shadowColor: "", shadowBlur: 0, shadowOffsetX: 0 };
  const log = (op: string) => (...args: unknown[]) => {
    calls.push({ op, args, alpha: state.globalAlpha, comp: state.globalCompositeOperation });
  };
  const gradient = () => ({ addColorStop: log("stop") });
  return new Proxy(state, {
    get(t, k: string) {
      if (k in t) return (t as Record<string, unknown>)[k];
      if (k === "createRadialGradient" || k === "createLinearGradient") return gradient;
      return log(k);
    },
    set(t, k: string, v) {
      (t as Record<string, unknown>)[k] = v;
      return true;
    },
  });
}
Object.defineProperty((win as unknown as { HTMLCanvasElement: { prototype: object } }).HTMLCanvasElement.prototype, "getContext", {
  configurable: true,
  writable: true,
  value() {
    return recorder();
  },
});

const F = await import("../src/lib/feel/finalRound");
const { FEEL_TIMINGS } = await import("../src/lib/feel/timings");
const { forceFeelLive } = await import("../src/lib/feel/live");
const { FinalRoundAmbience, paintSpotlight } = await import("../src/components/fx/FinalRoundAmbience");
const React = await import("react");
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");

/* 1. the signal */
F.setFinalRound({ mode: "practice", game: "breaker" });
check(F.finalRound() === null, "practice never shows it (the signal is ignored)");
F.setFinalRound({ mode: "room", game: "breaker" });
check(F.finalRound()?.mode === "room", "a room's final round shows it");
F.setFinalRound({ mode: "daily", game: "matchup" });
check(F.finalRound()?.mode === "daily", "the Daily's final round shows it");
F.setFinalRound(null);
check(F.finalRound() === null, "null ends it");

/* 2. where */
document.body.innerHTML = `<div data-game-frame-header data-box="header"></div><div id="mount"></div><div data-game-stage data-box="stage"><div data-arena-slot><div data-game-arena data-box="arena"></div></div></div>`;
const root = createRoot(document.getElementById("mount")!);
await act(async () => root.render(React.createElement(FinalRoundAmbience)));
const layer = () => document.querySelector(".feel-final");
check(!layer(), "no markup before the signal");
forceFeelLive(false);
await act(async () => F.setFinalRound({ mode: "room", game: "matchup" }));
check(!layer(), "off a live board (an intro demo, a replay, a reveal): nothing");
await act(async () => F.setFinalRound(null));
forceFeelLive(true);
calls.length = 0;
await act(async () => F.setFinalRound({ mode: "room", game: "matchup" }));
check(layer()?.parentElement === document.body && !!layer()?.querySelector(".feel-final-spotlight") && !!layer()?.querySelector(".feel-final-embers"), "a live final round: the spotlight and the embers, in a layer on the page's body");
const css = readFileSync(new URL("../src/lib/feel/feel.css", import.meta.url), "utf8");
const rule = /\.feel-final \{[^}]*\}/.exec(css)?.[0] ?? "";
check(/pointer-events:\s*none/.test(rule) && /z-index:\s*40/.test(rule), "pointer-events none, under the shared edge (z 40 < 45)");

/* 6. the spotlight (painted on mount) */
{
  const fills = calls.filter((c) => c.op === "fillRect");
  const darks = fills.filter((c) => c.comp === "source-over");
  const dark = darks[0];
  const cuts = fills.filter((c) => c.comp === "destination-out").map((c) => (c.args as number[]).join(","));
  const a = BOXES["arena"]!;
  const h = BOXES["header"]!;
  check(darks.length >= 2 && dark!.alpha === FEEL_TIMINGS.finalRound.spotlightSurround && dark!.alpha >= 0.5 && darks[1]!.alpha === FEEL_TIMINGS.finalRound.spotlightDark && darks[1]!.alpha > dark!.alpha, `clearly visible (Joe, 30 Nov 2026): the surround falls away (${dark?.alpha} of the scrim), deepening to the corners (${darks[1]?.alpha})`);
  check(cuts.includes([a.x, a.y, a.w, a.h].join(",")), "the play area is cut out whole: no play element is darkened");
  check(cuts.includes([a.x - 20000, a.y, a.w, a.h].join(",")), "…its edge softened outwards only (the feather lies outside it)");
  check(cuts.includes([h.x, h.y, h.w, h.h].join(",")), "the header is cut out too");
}

/* 3. the embers' rules */
{
  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const T = FEEL_TIMINGS.finalRound;
  const list = Array.from({ length: 400 }, () => F.newEmber(0, 375, 667, r));
  const sizes = list.map((e) => e.size);
  const speeds = list.map((e) => e.rise / e.life);
  check(sizes.every((s) => s >= T.emberSizePx[0] && s <= T.emberSizePx[1]) && Math.max(...sizes) - Math.min(...sizes) > 1, "fine and varied in size");
  check(Math.max(...speeds) / Math.min(...speeds) > 1.8, "varied in speed");
  check(F.emberCap(false) === 14 && F.emberCap(true) === 8, `present, still never a shower: at most ${F.emberCap(false)} at once (${F.emberCap(true)} with reduced effects; Joe, 30 Nov 2026)`);
  const gaps = Array.from({ length: 200 }, () => F.emberGap(r));
  check(gaps.every((g) => g >= 300 && g <= 600), "a new ember every 0.3–0.6 s");
  check(list.every((x) => x.rise >= 667 * 0.28) && list.some((x) => x.rise >= 667 * 0.4), "rising through the lower third of the screen");
  const e = list[0]!;
  const at = (t: number) => F.emberAt(e, t * e.life, 667);
  check(at(0.02)!.alpha < at(0.2)!.alpha && at(0.95)!.alpha < at(0.5)!.alpha && at(0.999)!.alpha < 0.05 && F.emberAt(e, e.life, 667) === null, "each fades in, then gently out to nothing");
  check(at(0)!.y >= 667 && at(0.5)!.y < at(0.1)!.y && list.every((x) => x.rise <= 667 * T.emberRise[1]), "rising from the bottom edge, never past its share of the screen");
  check(F.inClear(10, 10, [BOXES["header"]!]) && !F.inClear(100, 400, [BOXES["header"]!]), "the kept-clear test");
  // A board that fills the screen (Gemstone, pilot.ts embersIn "margins"): the side margins and the strip under it only.
  const play = { x: 26, y: 120, w: 323, h: 500 };
  const lanes = F.emberLanes(375, 667, play, true);
  let overBoard = 0;
  let inStrip = 0;
  for (let i = 0; i < 600; i++) {
    const e = F.newEmber(0, 375, 667, r, lanes);
    for (let k = 0; k <= 20; k++) {
      const p = F.emberAt(e, (k / 20) * e.life * 0.999, 667);
      if (!p) continue;
      if (p.x > play.x && p.x < play.x + play.w && p.y < play.y + play.h) overBoard++;
      if (p.y > play.y + play.h && p.x > play.x && p.x < play.x + play.w) inStrip++;
    }
  }
  check(overBoard === 0 && inStrip > 0, `Gemstone: embers rise beside the board and in the strip under it, never over it (${overBoard} over, ${inStrip} in the strip)`);
  check(F.emberLanes(375, 667, play, false).lanes.length === 1, "every other game: the whole width");
  const P = await import("../src/lib/feel/pilot");
  check(P.FEEL_PILOT_LOOK.matchup.embersIn === "margins" && P.FEEL_PILOT_LOOK.breaker.embersIn === undefined, "Gemstone uses the margins; Breaker the whole width");
}

/* 4. drawn over a second of frames */
{
  calls.length = 0;
  await act(async () => new Promise((res) => setTimeout(res, 1500)));
  const cores = calls.filter((c) => c.op === "arc").map((c) => c.args as number[]);
  const a = BOXES["arena"]!;
  const foot = { x: a.x, y: a.y + a.h * 0.86, w: a.w, h: a.h * 0.14 }; // Gemstone's goals rows (pilot.ts hudBottom 0.14)
  const inBox = (x: number, y: number, b: { x: number; y: number; w: number; h: number }) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  check(cores.length > 0, `embers drawn (${cores.length / 2} ember frames)`);
  check(cores.every(([x, y]) => !inBox(x!, y!, BOXES["header"]!)), "never over the header");
  check(cores.every(([x, y]) => !inBox(x!, y!, foot)), "never over the game's own scoreboard rows");
  const perFrame = calls.reduce<number[]>((acc, c) => (c.op === "clearRect" ? [...acc, 0] : c.op === "arc" && acc.length ? [...acc.slice(0, -1), acc.at(-1)! + 0.5] : acc), []);
  check(perFrame.every((n) => n <= F.emberCap(false)), `never more than the cap in a frame (most ${Math.max(0, ...perFrame)})`);
}
await act(async () => F.setFinalRound(null));
check(!layer(), "gone when the round ends");

/* 5. reduced motion */
reduced = true;
calls.length = 0;
await act(async () => F.setFinalRound({ mode: "room", game: "breaker" }));
const first = calls.filter((c) => c.op === "arc").length;
await act(async () => new Promise((res) => setTimeout(res, 600)));
const after = calls.filter((c) => c.op === "arc").length;
check(first === FEEL_TIMINGS.finalRound.stillGlints * 2 && after === first && calls.filter((c) => c.op === "arc").every((c) => c.alpha <= 0.5), `reduced motion: ${first / 2} still, faint glints, drawn once (no loop)`);
reduced = false;
await act(async () => F.setFinalRound(null));
void paintSpotlight;

forceFeelLive(null);
await act(async () => root.unmount());
await win.happyDOM.close();

if (failures.length) {
  console.log(`feel-final-check: FAIL (${failures.length} of ${failures.length + passes})`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`feel-final-check: PASS (${passes} checks)`);
