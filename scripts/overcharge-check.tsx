/**
 * Overcharge, O1 (lane C, set 2, 29 Nov 2026): the shared kit, before any game deals it. No score changes here.
 *
 *  1. The window (src/lib/arcade/overcharge.ts): 8 s (480 ticks), whole ticks, within 25–65 % of the run, the same for
 *     every call with the same seed (every player of a room), spread across seeds, a pure function of the seed (it draws
 *     nothing from a game's own stream); the doubling counts units inside the window only.
 *  2. The phases (lib/feel/overcharge.ts): build-up 1.5 s before, on, ending over its last 1.5 s, then idle.
 *  3. Through the real arcade observer on a live board (happy-dom, React): the charge haptic and the edge building at the
 *     warning; the steady gold edge in the window; three slow pulses on the edge over the last 1.5 s (reduced motion:
 *     three gentle steps, no flashes); at the end the power-down haptic and the edge off; a run ending inside the window
 *     ends it too. No in-game pill (Joe, 29 Nov 2026): lane A's header reads useOvercharge() → { active, build, msLeft }
 *     (build-up: the time until it opens; the window: the time left; tenths of a second, the same object until it
 *     changes; idle a second after the last frame, as when the stage goes mid-window).
 *  4. Nothing on a game without a window, in an intro demo, a replay, or off a live board (useOvercharge idle there too);
 *     no pill mounted or styled.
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
const { useOvercharge } = await import("../src/lib/feel/useOvercharge");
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
// Lane A's header reads Overcharge through useOvercharge() (Joe, 29 Nov 2026: no in-game pill); a probe renders it.
const seen: { active: boolean; build: boolean; msLeft: number }[] = [];
function Probe() {
  const v = useOvercharge();
  seen.push(v);
  return React.createElement("i", { id: "oc-probe", "data-active": String(v.active), "data-build": String(v.build), "data-ms": String(v.msLeft) });
}
void layerRef;
await act(async () => root.render(React.createElement(React.Fragment, null, React.createElement(ScreenEdge), React.createElement(Probe))));
const probe = () => document.getElementById("oc-probe")!.dataset;
const idleView = () => probe()["active"] === "false" && probe()["build"] === "false" && probe()["ms"] === "0";
const holds: string[] = [];
const offHold = E.onEdgeHold((e) => holds.push(`${e.tone}:${e.mode}`));
// Lane D's sounds go through soundCue (src/lib/fx/soundCues.ts), announced as "duelz-sound" events.
const cues: string[] = [];
window.addEventListener("duelz-sound", (e) => cues.push((e as CustomEvent<{ cue: string }>).detail.cue));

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
// Pill assertions removed with Joe's approval, 30 Nov 2026 (the 2× now lives in lane A's header)
const pill = () => document.querySelector(".feel-oc, .feel-oc-pill");
check(probe()["build"] === "true" && probe()["active"] === "false" && probe()["ms"] === String(Math.ceil(((w.from - 950) * 1000) / 60 / 100) * 100), `useOvercharge in the build-up: build, the time until it opens (${probe()["ms"]} ms)`);
check(!pill(), "no in-game pill (Joe, 29 Nov 2026)");
await run("breaker", [1001, 1240], w);
check(holds.join() === "gold:build,gold:on", "the window: the steady gold edge");
check(cues.filter((c) => c.startsWith("shared.overcharge")).join() === "shared.overchargeStart", "…and lane D's opening sound, once");
check(document.querySelector<HTMLElement>(".feel-edge-hold")?.dataset["mode"] === "on", "…held on the shared edge");
check(probe()["active"] === "true" && probe()["build"] === "false" && probe()["ms"] === "4000", `useOvercharge in the window: active, the time left in it (${probe()["ms"]} ms, half the window)`);
check(seen.every((v) => v.msLeft % 100 === 0), "msLeft moves in tenths of a second (ten renders a second at most)");
{
  const before = seen.length;
  await run("breaker", [1240], w);
  check(seen.length === before, "the same frame again: no new render (the same view object)");
}
check(!pill(), "…and still no pill");
void P;
played.length = 0;
await run("breaker", [1391], w);
const ending = played.find((p) => (p.el as HTMLElement).classList.contains("feel-edge-hold"));
const peaks = ending?.frames.filter((k) => k.opacity === 0.9).length ?? 0;
check(holds.at(-1) === "gold:ending" && peaks === 3 && ending?.frames.at(-1)?.opacity === 0 && ending.options.duration === F.OC_END_TICKS * (1000 / 60), `the last ${F.OC_END_TICKS / 60} s: three slow bright–dim pulses, then off (${peaks} peaks)`);
await run("breaker", [1481], w);
check(count(beat("powerDown")) === 1 && holds.at(-1) === "gold:off" && idleView(), "the end: the power-down haptic, the edge off, useOvercharge idle");
check(cues.filter((c) => c.startsWith("shared.overcharge")).join() === "shared.overchargeStart,shared.overchargeEnd", "…and lane D's closing sound, once");

fresh();
reduced = true;
await run("matchup", [800, 950, 1001, 1391], w);
const calm = played.filter((p) => (p.el as HTMLElement).classList.contains("feel-edge-hold")).at(-1);
check(!!calm && calm.frames.length === 4 && calm.options.easing === "steps(1, end)" && calm.frames.every((k, i, a) => i === 0 || (k.opacity as number) < (a[i - 1]!.opacity as number)), "reduced motion: three gentle steps down, no flashes");
reduced = false;
await run("matchup", [1481], w);

fresh();
await run("skyline", [800, 950, 1001, 1100], w, 1100);
check(count(beat("powerDown")) === 1 && holds.at(-1) === "gold:off" && idleView(), "a run ending inside the window ends it (useOvercharge idle)");
fresh();
await run("skyline", [1001, 1100], w);
check(probe()["active"] === "true", "mid-window…");
await act(async () => new Promise((r) => setTimeout(r, F.OVERCHARGE_STALE_MS + 100)));
check(idleView(), "…the stage gone (no frame for a second): useOvercharge idle");

/* 4. nothing where it shouldn't be */
fresh();
await run("breaker", [800, 950, 1001, 1391, 1481], undefined);
check(vibrations.length === 0 && holds.length === 0 && idleView(), "a round without a window (an older stamp): nothing, useOvercharge idle");
fresh();
forceFeelLive(false);
await run("breaker", [800, 950, 1001], w);
check(vibrations.length === 0 && !holds.some((h) => h !== "gold:off") && idleView(), "off a live board (a demo, a replay, a reveal): no haptic, no glow, useOvercharge idle");
{
  const fx = (await import("node:fs")).readFileSync(new URL("../src/components/duel/FxLayer.tsx", import.meta.url), "utf8");
  const css = (await import("node:fs")).readFileSync(new URL("../src/lib/feel/feel.css", import.meta.url), "utf8");
  check(!/OverchargePill/.test(fx) && !/\.feel-oc\b/.test(css), "nothing in the play area: no pill component mounted, no pill styles");
}
forceFeelLive(true);
fresh();
sound.hushForDemo(true);
E.edgeHold("gold", "on");
sound.hushForDemo(false);
check(holds.length === 0, "an intro demo: the edge holds nothing");
cues.length = 0;
await run("breaker", [800, 950, 1001, 1481], undefined);
check(!cues.some((c) => c.startsWith("shared.overcharge")), "no Overcharge sound on a round without a window");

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
