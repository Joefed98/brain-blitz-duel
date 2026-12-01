/**
 * The game-feel kit, PR C6 (lane C, 29 Nov 2026): one shared screen edge for every edge effect, and its API for lane B.
 * Presentation only (happy-dom, React, Element.animate mocked).
 *
 *  1. Where it runs (Joe's amendments of 29 Nov 2026): a full rectangle round the whole window on every device, over
 *     the header, its score, the rail and the side panels; drawn in a layer fixed to the window (the page's body).
 *  2. The API: `edgeFlash(tone, kind)`, tone "gold" | "green" | "red" | "cyan", kind "flash" (default) | "beat". Lane B's
 *     green GO flash draws through the same layer; a flash is strong and gone within its second; a beat subtle, peaking
 *     18 % in; nothing in an intro demo or a replay; no markup before the first call or 2 s after the last.
 *  3. A fine glow: the flash and the beat are inset box-shadows reaching at most 20 px in (the middle untouched),
 *     pointer-events none; reduced motion: a flash a soft tint, beats a faint still glow (no beat), gone after the last.
 *
 *   bun scripts/feel-edge-check.tsx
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
const BOXES: Record<string, { x: number; y: number; w: number; h: number }> = {
  layer: { x: 0, y: 0, w: 375, h: 667 },
  header: { x: 0, y: 0, w: 375, h: 60 },
  stage: { x: 0, y: 60, w: 375, h: 607 },
};
Object.defineProperty((win as unknown as { HTMLElement: { prototype: object } }).HTMLElement.prototype, "getBoundingClientRect", {
  configurable: true,
  writable: true,
  value(this: HTMLElement) {
    const b = BOXES[this.dataset["box"] ?? ""] ?? { x: 0, y: 0, w: 0, h: 0 };
    return { left: b.x, top: b.y, width: b.w, height: b.h, right: b.x + b.w, bottom: b.y + b.h, x: b.x, y: b.y };
  },
});

const E = await import("../src/lib/feel/edge");
const sound = await import("../src/lib/sound");
const { ScreenEdge } = await import("../src/components/fx/ScreenEdge");
const React = await import("react");
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");

/* 1. where it runs */
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
check(same(E.edgeBox(), { x: 0, y: 0, w: 375, h: 667 }), "a phone: round the whole window");
(win as unknown as { innerWidth: number; innerHeight: number }).innerWidth = 1366;
(win as unknown as { innerWidth: number; innerHeight: number }).innerHeight = 768;
check(same(E.edgeBox(), { x: 0, y: 0, w: 1366, h: 768 }), "a computer: round the whole window too (over the rail and the panels)");
(win as unknown as { innerWidth: number; innerHeight: number }).innerWidth = 375;
(win as unknown as { innerWidth: number; innerHeight: number }).innerHeight = 667;

// The crackle on the top edge (over the header) keeps to the very edge.
{
  const X = await import("../src/lib/feel/crackle");
  let deepest = 0;
  for (let seed = 1; seed <= 300; seed++)
    for (const step of [X.CRACKLE_STEPS.overload, X.CRACKLE_STEPS.lightning])
      for (const line of X.crackleStrike(seed * 7919, 375, 667, 0, step).lines) for (const p of line) deepest = Math.max(deepest, p.y);
  check(deepest <= X.TOP_INWARD_MAX + X.TOP_BRANCH_MAX + 6, `top-edge strikes stay within ${Math.round(deepest)} px of the top (the header reads through)`);
}

/* 2. the API, through the real layer */
document.body.innerHTML = `<div data-box="layer" id="layer"></div><div id="mount"></div><div data-game-frame-header data-box="header"></div><div data-game-stage data-box="stage"></div>`;
const root = createRoot(document.getElementById("mount")!);
await act(async () => root.render(React.createElement(ScreenEdge)));
// The layer is a portal on the page's body.
const mount = { get innerHTML() { return document.querySelector(".feel-edge-layer")?.outerHTML ?? ""; }, querySelector: <T extends Element>(q: string) => document.querySelector<T>(q) };
check(mount.innerHTML === "", "no markup before the first call");
played.length = 0;
await act(async () => E.edgeFlash("green"));
const flash = mount.querySelector<HTMLElement>(".feel-edge-flash");
check(flash?.dataset["tone"] === "green" && flash.style.top === "0px" && flash.style.height === "667px" && flash.style.width === "375px" && flash.closest(".feel-edge-layer")?.parentElement === document.body, "lane B's GO: edgeFlash(\"green\") flashes green round the whole window, in the layer on the page's body");
const f = played.find((p) => p.el === flash);
check(!!f && f.frames.some((k) => k.opacity === 1) && f.frames.at(-1)?.opacity === 0 && (f.options.duration as number) < 1000, "a flash is strong and gone within its second");
played.length = 0;
await act(async () => E.edgeFlash("red", "beat"));
const beatEl = mount.querySelector<HTMLElement>(".feel-edge-beat");
const b = played.find((p) => p.el === beatEl);
check(beatEl?.dataset["tone"] === "red" && !!b && b.frames[1]?.offset === 0.18 && (b.frames[1]?.opacity as number) <= 0.7 && b.frames.at(-1)?.opacity === 0, "a beat is subtle and peaks 18 % in");
// Joe's notes (29 Nov 2026): a flash may carry its own length (the 10 s mark's 1.8 s, FEEL_TIMINGS.surgeFlashMs); the
// default stays EDGE_FLASH_MS, so lane B's GO flash is unchanged.
{
  played.length = 0;
  await act(async () => E.edgeFlash("gold", "flash", 1800));
  const long = played.find((p) => (p.el as HTMLElement).classList.contains("feel-edge-flash"));
  check(long?.options.duration === 1800 && long.frames.at(-1)?.opacity === 0, `a flash with its own length runs that long (${long?.options.duration} ms)`);
  played.length = 0;
  await act(async () => E.edgeFlash("green"));
  const plain = played.find((p) => (p.el as HTMLElement).classList.contains("feel-edge-flash"));
  check(plain?.options.duration === E.EDGE_FLASH_MS && E.EDGE_FLASH_MS === 900, `the default flash keeps ${E.EDGE_FLASH_MS} ms`); // Changed with Joe's approval, 30 Nov 2026
  // GO (Joe, 30 Nov 2026): its own kind, edgeFlash("green", "go"): 1.2 s (FEEL_TIMINGS.goFlashMs), in at once, a gentle fade.
  played.length = 0;
  await act(async () => E.edgeFlash("green", "go"));
  const go = played.find((p) => (p.el as HTMLElement).classList.contains("feel-edge-flash"));
  const goEl = document.querySelector<HTMLElement>(".feel-edge-flash");
  const steps = go?.frames.map((k) => k.opacity as number) ?? [];
  check(go?.options.duration === 1200 && E.EDGE_GO_MS === 1200 && goEl?.dataset["tone"] === "green", `GO: edgeFlash("green", "go") runs ${go?.options.duration} ms, green`);
  check(steps[0] === 1 && steps.at(-1) === 0 && steps.every((v, i) => i === 0 || v <= steps[i - 1]!), `GO: in at once, then a gentle fade with no second peak (${steps.join(" → ")})`);
}
for (const tone of ["gold", "cyan"] as const) {
  await act(async () => E.edgeFlash(tone));
  check(mount.querySelector<HTMLElement>(".feel-edge-flash")?.dataset["tone"] === tone, `edgeFlash("${tone}")`);
}
await act(async () => new Promise((r) => setTimeout(r, E.EDGE_FLASH_MS + 2100)));
check(mount.innerHTML === "", "no markup 2 s after the last call");
played.length = 0;
sound.hushForDemo(true);
await act(async () => E.edgeFlash("green"));
sound.hushForDemo(false);
sound.quietForReplay(true);
await act(async () => E.edgeFlash("gold"));
sound.quietForReplay(false);
check(played.length === 0 && mount.innerHTML === "", "nothing in an intro demo or a replay");

/* 3. a fine glow; reduced motion */
const css = readFileSync(new URL("../src/lib/feel/feel.css", import.meta.url), "utf8");
for (const name of ["feel-edge-flash", "feel-edge-beat"]) {
  const rule = [...css.matchAll(new RegExp(`\\.${name} \\{[^}]*\\}`, "g"))].map((m) => m[0]).find((r) => /box-shadow/.test(r)) ?? "";
  const reach = [...rule.matchAll(/inset 0 0 (\d+(?:\.\d+)?)px (\d+(?:\.\d+)?)px/g)].map((m) => Number(m[1]) + Number(m[2]));
  check(/box-shadow/.test(rule) && !/background/.test(rule) && reach.length > 0 && reach.every((r) => r <= 20), `${name}: a fine edge glow, ${Math.max(...reach)} px deep at most`);
}
check(/\.feel-edge-layer \{[^}]*pointer-events:\s*none/.test(css), "pointer-events none");
reduced = true;
played.length = 0;
await act(async () => E.edgeFlash("gold"));
const calm = played.find((p) => (p.el as HTMLElement).classList.contains("feel-edge-flash"));
check(!!calm && calm.frames.every((k) => (k.opacity as number) <= 0.4), "reduced motion: a flash is a soft tint");
played.length = 0;
await act(async () => E.edgeFlash("red", "beat"));
check(played.every((p) => !(p.el as HTMLElement).classList.contains("feel-edge-beat")) && mount.querySelector(".feel-edge-beat[data-still]") !== null, "reduced motion: a beat is a faint still glow, no pulse");
played.length = 0;
await act(async () => E.edgeFlash("green", "go"));
{
  const calmGo = played.find((p) => (p.el as HTMLElement).classList.contains("feel-edge-flash"));
  check(!!calmGo && calmGo.options.duration === 1200 && calmGo.frames.every((k) => (k.opacity as number) <= 0.4), "reduced motion: GO is a soft tint over the same 1.2 s");
}
await act(async () => new Promise((r) => setTimeout(r, 1700)));
check(mount.querySelector(".feel-edge-beat[data-still]") === null, "…gone 1.5 s after the last beat");
reduced = false;
await act(async () => root.unmount());
await win.happyDOM.close();

if (failures.length) {
  console.log(`feel-edge-check: FAIL (${failures.length} of ${failures.length + passes})`);
  for (const f2 of failures) console.log(`  FAIL ${f2}`);
  process.exit(1);
}
console.log(`feel-edge-check: PASS (${passes} checks)`);
