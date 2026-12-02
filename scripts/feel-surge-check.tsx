/**
 * The game-feel kit, PR C4 (lane C, 29 Nov 2026): the last ten seconds' Surge. Presentation only (happy-dom, React,
 * navigator.vibrate and Element.animate mocked).
 *
 *  1. The rules: the beat from 10 s to 1 s, the heartbeat from 5 s and twice a second from 3 s; the timer's label read.
 *  2. On a pilot's live round: never the full-screen surge (Joe, 29 Nov 2026); at the 10 s mark one strong gold flash
 *     on the edges only (an inset glow on the charging frame's box: the middle untouched); then each time the timer's
 *     spoken label moves to its next second the edge beats in red, on that same change (the render that restarts lane
 *     A's red pulse), peaking 18 % in as the timer's pulse does; nine beats (9 s to 1 s), none at 0, then nothing in
 *     the markup; the heartbeat keeps time from 5 s (8 beats over the last five seconds); the edge sits on the charging
 *     frame's box (below the scoreboard rows).
 *  3. It doesn't fight the charge: with the combo's frame charged the beat is in the charge's colour.
 *  4. Reduced motion: the flash a soft edge tint, a faint, still edge (no beat), the haptic kept. Off a live board, or a
 *     game outside the pilot: no flash, no beat, no markup.
 *
 *   bun scripts/feel-surge-check.tsx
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
// The window: 375 × 667 (the edge layer is fixed to it).
Object.defineProperty(win, "innerWidth", { configurable: true, writable: true, value: 375 });
Object.defineProperty(win, "innerHeight", { configurable: true, writable: true, value: 667 });
const vibrations: unknown[] = [];
Object.defineProperty(navigator, "vibrate", { configurable: true, writable: true, value: (p: unknown) => (vibrations.push(p), true) });
type Played = { el: Element; frames: Keyframe[]; options: KeyframeAnimationOptions; atLabel: string | null };
const played: Played[] = [];
let currentLabel: string | null = null;
Object.defineProperty((win as unknown as { Element: { prototype: object } }).Element.prototype, "animate", {
  configurable: true,
  writable: true,
  value(this: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
    played.push({ el: this, frames, options, atLabel: currentLabel });
    return { onfinish: null, oncancel: null, cancel() {}, finished: Promise.resolve() };
  },
});
const BOXES: Record<string, { x: number; y: number; w: number; h: number }> = { layer: { x: 0, y: 0, w: 375, h: 667 }, header: { x: 0, y: 0, w: 375, h: 60 }, arena: { x: 31, y: 60, w: 314, h: 591 } };
Object.defineProperty((win as unknown as { HTMLElement: { prototype: object } }).HTMLElement.prototype, "getBoundingClientRect", {
  configurable: true,
  writable: true,
  value(this: HTMLElement) {
    const b = BOXES[this.dataset["box"] ?? ""] ?? { x: 0, y: 0, w: 0, h: 0 };
    return { left: b.x, top: b.y, width: b.w, height: b.h, right: b.x + b.w, bottom: b.y + b.h, x: b.x, y: b.y };
  },
});

const S = await import("../src/lib/feel/surge");
const C = await import("../src/lib/feel/combo");
const H = await import("../src/lib/haptics");
const P = await import("../src/lib/feel/pilot");
const { forceFeelLive } = await import("../src/lib/feel/live");
const { FX_EVENT } = await import("../src/lib/fx");
const { SurgePulse } = await import("../src/components/fx/SurgePulse");
const { ScreenEdge } = await import("../src/components/fx/ScreenEdge");
const { resetSurgeForTest } = await import("../src/design/motifs/surge");
const React = await import("react");
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");

/* 1. the rules */
check(S.labelSeconds("9 seconds remaining") === 9 && S.labelSeconds("1 second remaining") === 1 && S.labelSeconds("") === null, "the timer's spoken label read");
check([11, 10, 6, 5, 4, 3, 1, 0].map((n) => { const b = S.surgeBeat(n); return `${b.pulse ? "p" : "-"}${b.beats}`; }).join() === "-0,p0,p0,p1,p1,p2,p2,-0", "beats from 10 s to 1 s; the heartbeat from 5 s, twice a second from 3 s");
check(S.SURGE_PULSE_PEAK === 0.18, "the edge peaks 18 % into its second, as lane A's timer pulse does");

/* 2.–4. the component */
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const beat = [...(H.HAPTIC_PATTERNS.heartbeat as readonly number[])];
const heartbeats = () => vibrations.filter((v) => JSON.stringify(v) === JSON.stringify(beat)).length;
const fire = (hook: string) => window.dispatchEvent(new CustomEvent(FX_EVENT, { detail: { hook, primitive: "timerPulse" } }));

/** `real`: the last five seconds a real second apart (the heartbeat's own timing); otherwise quick. */
async function round(opts: { pilot: "skyline" | "numhunt" | null; live: boolean; charged?: boolean; real?: boolean }) {
  document.body.innerHTML = `<div data-box="layer" id="layer"></div><div id="mount"></div><div data-game-frame-header data-box="header"></div><div role="timer" class="game-timer" aria-label="12 seconds remaining"></div><div data-game-stage><div data-game-arena data-box="arena" ${opts.pilot === "numhunt" ? "data-ascend-art" : ""}></div></div>`;
  S.resetSurgeForTest?.();
  S.resetSurgeFeelForTest();
  C.resetComboForTest();
  resetSurgeForTest();
  H.resetHapticsForTest();
  played.length = 0;
  vibrations.length = 0;
  forceFeelLive(opts.live);
  if (opts.pilot === "skyline") S.notePilotFrame("skyline");
  if (opts.charged) C.setCombo("skyline", 5);
  const root = createRoot(document.getElementById("mount")!);
  const layerRef = { current: document.getElementById("layer") };
  void layerRef;
  await act(async () => root.render(React.createElement(React.Fragment, null, React.createElement(SurgePulse), React.createElement(ScreenEdge))));
  const timer = document.querySelector('[role="timer"]')!;
  const surges: number[] = [];
  const pulses: Played[] = [];
  const flashes: Played[] = [];
  await act(async () => {
    currentLabel = "10 seconds remaining";
    timer.setAttribute("aria-label", currentLabel);
    fire("onTimerWarning10");
  });
  surges.push(document.querySelectorAll(".jz-surge[data-on]").length);
  for (let s = 9; s >= 0; s--) {
    if (opts.pilot === "skyline") S.notePilotFrame("skyline");
    await act(async () => {
      currentLabel = `${s} seconds remaining`;
      timer.setAttribute("aria-label", currentLabel);
      await wait(opts.real && s <= 5 && s >= 1 ? 1000 : 30);
    });
  }
  await act(async () => wait(2200));
  for (const p of played) if ((p.el as HTMLElement).classList?.contains("feel-edge-beat")) pulses.push(p);
  for (const p of played) if ((p.el as HTMLElement).classList?.contains("feel-edge-flash")) flashes.push(p);
  const markup = document.getElementById("mount")!.innerHTML + (document.querySelector(".feel-edge-layer")?.outerHTML ?? "");
  await act(async () => root.unmount());
  forceFeelLive(null);
  return { surges, pulses, flashes, markup };
}

{
  const r = await round({ pilot: "skyline", live: true });
  check(r.surges[0] === 0 && document.querySelectorAll(".jz-surge").length === 0, "never the full-screen surge during play");
  check(r.flashes.length === 1 && r.flashes[0]!.atLabel === "10 seconds remaining", "the 10 s mark: one gold flash on the edges");
  check((r.flashes[0]?.frames[1]?.opacity as number) === 1 && r.flashes[0]?.frames.at(-1)?.opacity === 0 && (r.flashes[0]!.options.duration as number) === S.SURGE_FLASH_MS && S.SURGE_FLASH_MS >= 1600 && S.SURGE_FLASH_MS <= 2000, `a strong flash, about 1.8 s (${r.flashes[0]?.options.duration} ms; Joe, 29 Nov 2026)`);
  {
    const fl = r.flashes[0]!;
    const peakAt = fl.frames.findIndex((k) => k.opacity === 1);
    const tail = fl.frames.slice(peakAt + 1).filter((k) => typeof k.offset === "number");
    check(tail.length >= 2 && tail.every((k, i) => i === 0 || (k.opacity as number) <= (tail[i - 1]!.opacity as number)), "…fading gently (in steps down, no second peak) into the first red beat");
  }
  check(r.pulses.length === 9, `then the red edge beats once a second from 9 to 1 (${r.pulses.length})`);
  check(r.pulses.every((p, i) => p.atLabel === `${9 - i} seconds remaining`), "each beat on the timer's own change to its next second");
  check(r.pulses.every((p) => p.frames[1]?.offset === 0.18 && p.frames.at(-1)?.opacity === 0 && (p.options.duration as number) < 1000), "each beat peaks 18 % in and has fallen away before the next");
  // Proposed by lane C for Joe's approval, 2 Dec 2026 (Joe's emphatic edges: the beats build a step a second, faint to strongest).
  { const B = (await import("../src/lib/feel/timings")).FEEL_TIMINGS.edges.surgeBeat.opacity; const pk = r.pulses.map((p) => p.frames[1]?.opacity as number); check(pk[0] === B[0] && pk.at(-1) === B[1] && B[1] <= 1 && pk.every((v, i) => i === 0 || v > pk[i - 1]!), `building a step stronger every second (peak opacity ${pk.map((v) => v.toFixed(2)).join(" → ")})`); }
  check(r.markup === "", "after 0 (and the edge's idle time): nothing left in the markup");
}
{
  const r = await round({ pilot: "skyline", live: true, real: true });
  void r;
  // The heartbeats of the last round: 5 and 4 once each, 3, 2 and 1 twice each.
  check(heartbeats() === 8, `the heartbeat keeps time from 5 s, twice a second from 3 s (${heartbeats()} of 8)`);
}
{
  document.body.innerHTML = "";
  const r = await round({ pilot: "skyline", live: true });
  const edge = r.pulses[0]?.el as HTMLElement | undefined;
  check(!!edge && edge.style.left === "0px" && edge.style.top === "0px" && edge.style.width === "375px" && edge.style.height === "667px", "the beat runs on the shared screen edge, round the whole window");
  check(edge?.dataset["tone"] === "red", "with no charge: the red beat");
  check((r.flashes[0]?.el as HTMLElement | undefined)?.dataset["tone"] === "gold", "the 10 s flash is gold");
}
{
  const r = await round({ pilot: "skyline", live: true, charged: true });
  check(r.pulses.length === 9 && (r.pulses[0]?.el as HTMLElement).dataset["tone"] === "cyan", "with the frame charged: the beat in the charge's colour, not a second border");
}
{
  const r = await round({ pilot: "numhunt", live: true });
  check(r.flashes.length === 1 && r.pulses.length === 9, "Ascend (a page pilot) too");
}
{
  reduced = true;
  const r = await round({ pilot: "skyline", live: true, real: true });
  reduced = false;
  check(r.pulses.length === 0, "reduced motion: no beat");
  check(r.flashes.length === 1 && r.flashes[0]!.frames.every((f) => (f.opacity as number) <= 0.4 && f.transform === undefined), "reduced motion: the flash a soft edge tint");
  check(heartbeats() === 8, "reduced motion: the heartbeat kept");
}
{
  const r = await round({ pilot: "skyline", live: false });
  check(r.flashes.length === 0 && r.pulses.length === 0 && heartbeats() === 0, "off a live board (a demo, a replay): nothing");
}
{
  const r = await round({ pilot: null, live: true });
  check(r.flashes.length === 0 && r.pulses.length === 0 && heartbeats() === 0 && r.markup === "", "a game outside the pilot: nothing");
}
{
  const { readFileSync } = await import("node:fs");
  const css = readFileSync(new URL("../src/lib/feel/feel.css", import.meta.url), "utf8");
  check(/\.feel-edge-beat\[data-still\] \{[^}]*opacity:\s*0\.3/.test(css), "reduced motion's still edge ends visible (a faint glow)");
  check(/\.feel-edge-layer \{[^}]*pointer-events:\s*none/.test(css), "pointer-events none");
  const flashRule = /\.feel-edge-flash \{[^}]*\}/.exec(css)?.[0] ?? "";
  const reach = [...flashRule.matchAll(/inset 0 0 (\d+)px (\d+)px/g)].map((m) => Number(m[1]) + Number(m[2]));
  check(/box-shadow/.test(flashRule) && !/background/.test(flashRule) && reach.every((r) => r <= 48), `the flash is an edge glow only, reaching ${Math.max(...reach)} px in at most (the middle stays fully visible)`);
}

await win.happyDOM.close();
if (failures.length) {
  console.log(`feel-surge-check: FAIL (${failures.length} of ${failures.length + passes})`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`feel-surge-check: PASS (${passes} checks)`);
