/**
 * Overcharge, O1 (lane C, set 2, 29 Nov 2026): the shared kit, before any game deals it. No score changes here.
 *
 *  1. The window (src/lib/arcade/overcharge.ts): 8 s (480 ticks), whole ticks, within 25–65 % of the run, the same for
 *     every call with the same seed (every player of a room), spread across seeds, a pure function of the seed (it draws
 *     nothing from a game's own stream); the doubling counts units inside the window only.
 *  2. The phases (lib/feel/overcharge.ts): build-up 1.5 s before, on, ending over its last 1.5 s, then idle.
 *  3. Through the real arcade observer on a live board (happy-dom, React): the charge haptic and the edge building at the
 *     warning; the steady gold edge and the pill (2× OVERCHARGE, its bar draining) in the window, the pill below the
 *     game's scoreboard rows; three slow pulses on the edge over the last 1.5 s (reduced motion: three gentle steps, no
 *     flashes); at the end the power-down haptic, the edge off and the pill gone; the sound slots asked for (silent
 *     until lane D's files); a run ending inside the window ends it too.
 *  4. Nothing on a game without a window, in an intro demo, a replay, or off a live board.
 *
 *   bun scripts/overcharge-check.tsx
 */
import { Window } from "happy-dom";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}

const win = new Window({ url: "https://joulz.uk/" });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "CustomEvent", "localStorage", "sessionStorage", "location", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame"] as const) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !["HTMLElement", "Element", "Node", "Event", "CustomEvent"].includes(key);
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
Object.defineProperty(win, "innerWidth", { configurable: true, writable: true, value: 375 });
Object.defineProperty(win, "innerHeight", { configurable: true, writable: true, value: 667 });
const vibrations: unknown[] = [];
Object.defineProperty(navigator, "vibrate", { configurable: true, writable: true, value: (p: unknown) => (vibrations.push(p), true) });
type Played = { el: Element; frames: Keyframe[]; options: KeyframeAnimationOptions };
const played: Played[] = [];
Object.defineProperty((win as unknown as { Element: { prototype: object } }).Element.prototype, "animate", {
  configurable: true,
  writable: true,
  value(this: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
    played.push({ el: this, frames, options });
    return { onfinish: null, oncancel: null, cancel() {}, finished: Promise.resolve() };
  },
});
const BOXES: Record<string, { x: number; y: number; w: number; h: number }> = { layer: { x: 0, y: 0, w: 375, h: 667 }, arena: { x: 29, y: 60, w: 317, h: 591 } };
Object.defineProperty((win as unknown as { HTMLElement: { prototype: object } }).HTMLElement.prototype, "getBoundingClientRect", {
  configurable: true,
  writable: true,
  value(this: HTMLElement) {
    const b = BOXES[this.dataset["box"] ?? ""] ?? { x: 0, y: 0, w: 0, h: 0 };
    return { left: b.x, top: b.y, width: b.w, height: b.h, right: b.x + b.w, bottom: b.y + b.h, x: b.x, y: b.y };
  },
});

const O = await import("../src/lib/arcade/overcharge");
const F = await import("../src/lib/feel/overcharge");
const E = await import("../src/lib/feel/edge");
const H = await import("../src/lib/haptics");
const P = await import("../src/lib/feel/pilot");
const sound = await import("../src/lib/sound");
const { forceFeelLive } = await import("../src/lib/feel/live");
const { arcadeFeedback } = await import("../src/lib/fx/arcade");
const { OverchargePill } = await import("../src/components/fx/OverchargePill");
const { ScreenEdge } = await import("../src/components/fx/ScreenEdge");
const React = await import("react");
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");

/* 1. the window */
const RUN = 90 * 60;
const starts = new Set<number>();
let inRange = true;
for (let seed = 1; seed <= 500; seed++) {
  const w = O.ocWindow(seed * 2654435761, RUN);
  starts.add(w.from);
  if (!(Number.isInteger(w.from) && w.to - w.from === O.OC_TICKS && w.from >= RUN * 0.25 && w.to <= RUN * 0.65)) inRange = false;
}
check(O.OC_TICKS === 480, "an 8 s window (480 ticks)");
check(inRange, "whole ticks, inside 25–65 % of the run, for 500 seeds");
check(starts.size > 200, `spread across seeds (${starts.size} different starts in 500)`);
check(JSON.stringify(O.ocWindow(12345, RUN)) === JSON.stringify(O.ocWindow(12345, RUN)), "the same seed, the same window: every player of a room");
const short = O.ocWindow(77, 60 * 60);
check(short.from >= 900 && short.to <= 2340, `a 60 s run too (${short.from}–${short.to})`);
const w = { from: 1000, to: 1480 };
check(!O.ocActive(w, 1000) && O.ocActive(w, 1001) && O.ocActive(w, 1480) && !O.ocActive(w, 1481), "the window: ticks after `from` up to `to`");
check(O.ocBonus(w, 1200, 3) === 3 && O.ocBonus(w, 900, 3) === 0 && O.ocBonus(w, 1200, 0) === 0 && O.ocBonus(undefined, 1200, 3) === 0, "2× inside: as many units again, none outside");
const src = (await import("node:fs")).readFileSync(new URL("../src/lib/arcade/overcharge.ts", import.meta.url), "utf8");
check(!/Math\.random|Date\.|performance\./.test(src.replace(/\/\*[\s\S]*?\*\//g, "")), "no random, no clock: integer and seed only");

/* 2. the phases */
check(
  [w.from - F.OC_WARN_TICKS, w.from - F.OC_WARN_TICKS + 1, w.from, w.from + 1, w.to - F.OC_END_TICKS, w.to - F.OC_END_TICKS + 1, w.to, w.to + 1].map((t) => F.ocPhase(w, t)).join() === "idle,warn,warn,on,on,ending,ending,idle",
  `build-up ${F.OC_WARN_TICKS / 60} s before, on, ending over the last ${F.OC_END_TICKS / 60} s, then idle (FEEL_TIMINGS.overcharge)`,
);
check(
  (await import("../src/lib/feel/timings")).FEEL_TIMINGS.overcharge.buildMs === F.OC_WARN_TICKS * (1000 / 60) && F.OC_WARN_TICKS === 144 && F.OC_END_TICKS === 144,
  "in proportion with the lengthened effects (Joe, 29 Nov 2026): 2.4 s each, the three end pulses 0.8 s apiece",
);

/* 3. the real observer on a live board */
document.body.innerHTML = `<div data-box="layer" id="layer"></div><div id="mount"></div><div data-game-stage><div data-game-arena data-box="arena"></div></div>`;
const root = createRoot(document.getElementById("mount")!);
const layerRef = { current: document.getElementById("layer") };
await act(async () => root.render(React.createElement(React.Fragment, null, React.createElement(ScreenEdge), React.createElement(OverchargePill, { layer: layerRef }))));
const holds: string[] = [];
const offHold = E.onEdgeHold((e) => holds.push(`${e.tone}:${e.mode}`));
const cues: string[] = [];
const playCue = sound.playCueSlot;
void playCue;

async function run(game: string, ticks: number[], oc: { from: number; to: number } | undefined, overAt = Infinity) {
  const observe = arcadeFeedback({ game });
  // Paced as play is: the haptics keep 150 ms between moments (lib/haptics.ts HAPTIC_GAP_MS).
  for (const t of ticks) {
    await act(async () => observe({ tick: t, oc, lives: 3 }, t >= overAt));
    await new Promise((r) => setTimeout(r, H.HAPTIC_GAP_MS + 20));
  }
}
const beat = (name: "charge" | "powerDown") => [...(H.HAPTIC_PATTERNS[name] as readonly number[])];
const count = (p: number[]) => vibrations.filter((v) => JSON.stringify(v) === JSON.stringify(p)).length;
const fresh = () => {
  vibrations.length = 0;
  holds.length = 0;
  played.length = 0;
  H.resetHapticsForTest();
  F.resetOverchargeForTest();
};

forceFeelLive(true);
fresh();
await run("breaker", [800, 950], w);
check(count(beat("charge")) === 1 && holds.join() === "gold:build", "the warning: the charge haptic, the gold edge building");
const pill = () => document.querySelector<HTMLElement>(".feel-oc-pill");
check(pill()?.dataset["phase"] === "warn" && pill()?.textContent?.includes("2×") === true && pill()?.textContent?.includes("OVERCHARGE") === true, "the pill shows from the warning: 2× OVERCHARGE");
await run("breaker", [1001, 1240], w);
check(holds.join() === "gold:build,gold:on", "the window: the steady gold edge");
check(document.querySelector<HTMLElement>(".feel-edge-hold")?.dataset["mode"] === "on", "…held on the shared edge");
const bar = document.querySelector<HTMLElement>(".feel-oc-bar");
check(bar?.style.transform === "scaleX(0.500)", `the bar drains (half the window left: ${bar?.style.transform})`);
const look = P.FEEL_PILOT_LOOK.breaker;
check(Math.abs(parseFloat(pill()!.style.top) - (60 + 591 * look.hudTop + 8)) < 0.5, "the pill sits just below Breaker's scoreboard row");
played.length = 0;
await run("breaker", [1391], w);
const ending = played.find((p) => (p.el as HTMLElement).classList.contains("feel-edge-hold"));
const peaks = ending?.frames.filter((k) => k.opacity === 0.9).length ?? 0;
check(holds.at(-1) === "gold:ending" && peaks === 3 && ending?.frames.at(-1)?.opacity === 0 && ending.options.duration === F.OC_END_TICKS * (1000 / 60), `the last ${F.OC_END_TICKS / 60} s: three slow bright–dim pulses, then off (${peaks} peaks)`);
await run("breaker", [1481], w);
check(count(beat("powerDown")) === 1 && holds.at(-1) === "gold:off" && !pill(), "the end: the power-down haptic, the edge off, the pill gone");

fresh();
reduced = true;
await run("matchup", [800, 950, 1001, 1391], w);
const calm = played.filter((p) => (p.el as HTMLElement).classList.contains("feel-edge-hold")).at(-1);
check(!!calm && calm.frames.length === 4 && calm.options.easing === "steps(1, end)" && calm.frames.every((k, i, a) => i === 0 || (k.opacity as number) < (a[i - 1]!.opacity as number)), "reduced motion: three gentle steps down, no flashes");
reduced = false;
await run("matchup", [1481], w);

fresh();
await run("skyline", [800, 950, 1001, 1100], w, 1100);
check(count(beat("powerDown")) === 1 && holds.at(-1) === "gold:off" && !pill(), "a run ending inside the window ends it");

/* 4. nothing where it shouldn't be */
fresh();
await run("breaker", [800, 950, 1001, 1391, 1481], undefined);
check(vibrations.length === 0 && holds.length === 0 && !pill(), "a round without a window (an older stamp): nothing");
fresh();
forceFeelLive(false);
await run("breaker", [800, 950, 1001], w);
check(vibrations.length === 0 && !holds.some((h) => h !== "gold:off"), "off a live board (a demo, a replay, a reveal): no haptic, no glow");
forceFeelLive(true);
fresh();
sound.hushForDemo(true);
E.edgeHold("gold", "on");
sound.hushForDemo(false);
check(holds.length === 0, "an intro demo: the edge holds nothing");
check(sound.playCueSlot("shared.overchargeStart") === false && sound.playCueSlot("shared.overchargeEnd") === false, "the sound slots are asked for and silent until lane D's files");
void cues;

offHold();
forceFeelLive(null);
await act(async () => root.unmount());
await win.happyDOM.close();
if (failures.length) {
  console.log(`overcharge-check: FAIL (${failures.length} of ${failures.length + passes})`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`overcharge-check: PASS (${passes} checks)`);
