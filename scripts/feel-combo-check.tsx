/**
 * The game-feel kit, PR C2 (lane C, 29 Nov 2026): the milestone callouts and the charging frame. Presentation only.
 *
 *  1. The table: ×3 CHARGED, ×5 SUPERCHARGED, ×8 OVERLOAD, ×12 LIGHTNING (Joe's decision), levels and crossings.
 *  2. The store: rises burst the milestone passed (a jump past two shows the higher), levels step, a fall drains, an
 *     idle Gemstone or Ascend combo drains after its time, the arcade observer reads each pilot's own combo (and only
 *     the pilots'), a run's end drains, and Ascend's wrong tap breaks its combo through the kit.
 *  3. The look (ComboCharge in happy-dom, React): no markup at all until a live combo moment and none off a live
 *     board; the frame's level follows the combo; each milestone's word bursts once in the upper play area, below its
 *     top 64 px, on one line, within the play area's width at 375 px; arcs crackle from the third level and not under
 *     reduced motion; reduced motion fades the callout and drains with a plain fade; the drain returns the frame to 0.
 *
 *   bun scripts/feel-combo-check.tsx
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
  if (!/^(HTML|SVG|Mutation|Resize|Text|Comment|Document|Custom|Node|Event|Intersection)/.test(key) || key in globalThis) continue;
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: (win as unknown as Record<string, unknown>)[key] });
}
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let reduced = false;
const matchMedia = (query: string) => ({ matches: query.includes("prefers-reduced-motion") ? reduced : false, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
Object.defineProperty(win, "matchMedia", { configurable: true, writable: true, value: matchMedia });
Object.defineProperty(globalThis, "matchMedia", { configurable: true, writable: true, value: matchMedia });

// Element.animate: a recording stand-in whose animations finish when asked.
type Played = { el: Element; frames: Keyframe[]; options: KeyframeAnimationOptions; finish: () => void };
const played: Played[] = [];
Object.defineProperty((win as unknown as { HTMLElement: { prototype: object } }).HTMLElement.prototype, "animate", {
  configurable: true,
  writable: true,
  value(this: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
    const a = { onfinish: null as null | (() => void), oncancel: null as null | (() => void), cancel() {}, finished: Promise.resolve() };
    played.push({ el: this, frames, options, finish: () => a.onfinish?.() });
    return a;
  },
});
// Boxes: the effects layer at the origin, the play area 375 × 551 at y 60 (under a 60 px header).
const BOXES: Record<string, { x: number; y: number; w: number; h: number }> = { layer: { x: 0, y: 0, w: 375, h: 667 }, arena: { x: 0, y: 60, w: 375, h: 551 } };
Object.defineProperty((win as unknown as { HTMLElement: { prototype: object } }).HTMLElement.prototype, "getBoundingClientRect", {
  configurable: true,
  writable: true,
  value(this: HTMLElement) {
    const b = BOXES[this.dataset["box"] ?? ""] ?? { x: 0, y: 0, w: 0, h: 0 };
    return { left: b.x, top: b.y, width: b.w, height: b.h, right: b.x + b.w, bottom: b.y + b.h, x: b.x, y: b.y };
  },
});

const M = await import("../src/lib/feel/milestones");
const C = await import("../src/lib/feel/combo");
const { forceFeelLive } = await import("../src/lib/feel/live");
const { calloutPlace, CALLOUT_TOP_MIN, CALLOUT_EM_PER_LETTER, CALLOUT_PEAK_SCALE } = await import("../src/components/fx/ComboCharge");
const React = await import("react");
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { ComboCharge } = await import("../src/components/fx/ComboCharge");

/* 1. the table */
check(JSON.stringify(M.COMBO_MILESTONES) === JSON.stringify([{ at: 3, word: "CHARGED" }, { at: 5, word: "SUPERCHARGED" }, { at: 8, word: "OVERLOAD" }, { at: 12, word: "LIGHTNING" }]), "the milestones: ×3 CHARGED, ×5 SUPERCHARGED, ×8 OVERLOAD, ×12 LIGHTNING");
check([0, 2, 3, 4, 5, 7, 8, 11, 12, 30].map(M.chargeLevel).join() === "0,0,1,1,2,2,3,3,4,4", "levels step at each milestone");
check(M.milestoneCrossed(2, 3)?.word === "CHARGED" && M.milestoneCrossed(3, 4) === null && M.milestoneCrossed(2, 9)?.word === "OVERLOAD", "crossings: once each, a jump shows the higher");

/* 2. the store */
const moments: string[] = [];
const off = C.onComboMoment((m) => moments.push(m.kind === "milestone" ? `${m.kind}:${m.milestone.word}:${m.level}` : `${m.kind}:${m.level}`));
C.resetComboForTest();
for (const n of [1, 2, 3, 4, 5, 6, 8, 12, 0]) C.setCombo("skyline", n);
check(moments.join(" ") === "milestone:CHARGED:1 milestone:SUPERCHARGED:2 milestone:OVERLOAD:3 milestone:LIGHTNING:4 drain:0", `a run to 12 then a break: ${moments.join(" ")}`);
moments.length = 0;
C.resetComboForTest();
C.setCombo("skyline", 2);
C.setCombo("skyline", 1);
check(moments.length === 0, "a fall before any milestone drains nothing");
moments.length = 0;
C.resetComboForTest();
const S = (o: Record<string, number>) => ({ tick: 1, ...o });
C.comboFrame("breaker", S({ chain: 3 }), false);
C.comboFrame("matchup", S({ lastSteps: 5 }), false);
C.comboFrame("skyline", S({ streak: 8 }), false);
C.comboFrame("tripeaks", S({ run: 12 }), false);
C.comboFrame("rally", S({ chain: 30, streak: 30 }), false);
check(moments.join(" ") === "milestone:CHARGED:1 milestone:SUPERCHARGED:2 milestone:OVERLOAD:3 milestone:LIGHTNING:4", `each pilot's own combo (Breaker's chain, Gemstone's cascade, High Rise's streak, Summit's run), no other game: ${moments.join(" ")}`);
moments.length = 0;
C.comboFrame("tripeaks", S({ run: 12 }), true);
check(moments.join(" ") === "drain:0", "a run's end drains the charge");
// Idle drains (Gemstone's last cascade stays in its state).
moments.length = 0;
C.resetComboForTest();
const realTimeout = globalThis.setTimeout;
let pending: { fn: () => void; ms: number } | null = null;
(globalThis as { setTimeout: unknown }).setTimeout = (fn: () => void, ms: number) => ((pending = { fn, ms }), 1);
C.setCombo("matchup", 3);
check(pending?.ms === C.COMBO_IDLE_DRAIN_MS.matchup, "Gemstone: an idle combo drains after its time");
pending?.fn();
check(moments.join(" ") === "milestone:CHARGED:1 drain:0", `…and drains: ${moments.join(" ")}`);
pending = null;
C.resetComboForTest();
C.setCombo("skyline", 3);
check(pending === null, "High Rise keeps its charge while its streak stands");
(globalThis as { setTimeout: unknown }).setTimeout = realTimeout;
// Ascend through the kit: combos set it, a wrong tap breaks it, only on a live pilot board.
moments.length = 0;
C.resetComboForTest();
document.body.innerHTML = `<div data-game-stage><div data-game-arena data-ascend-art><button id="disc"></button></div></div>`;
const K = await import("../src/lib/fx/kit");
const disc = document.getElementById("disc")!;
forceFeelLive(true);
for (const n of [1, 2, 3]) K.gameFx("combo", disc, { count: n, silent: true });
K.gameFx("wrong", disc, { silent: true });
forceFeelLive(false);
K.gameFx("combo", disc, { count: 5, silent: true });
forceFeelLive(null);
check(moments.join(" ") === "milestone:CHARGED:1 drain:0", `Ascend: combo steps charge, a wrong tap drains, nothing off a live board: ${moments.join(" ")}`);
off();

/* 3. the look */
for (const word of ["CHARGED", "SUPERCHARGED", "OVERLOAD", "LIGHTNING"]) {
  const box = BOXES["arena"]!;
  const p = calloutPlace(box, word);
  const width = p.size * word.length * CALLOUT_EM_PER_LETTER * CALLOUT_PEAK_SCALE;
  check(width <= box.w - 32 + 0.5 && p.size >= 18, `${word}: fits the 375 px play area on one line at the burst's peak (${Math.round(width)} px at ${p.size} px)`);
  check(p.y - p.size >= box.y + CALLOUT_TOP_MIN - p.size && p.y >= box.y + CALLOUT_TOP_MIN && p.y < box.y + box.h * 0.3, `${word}: in the upper play area, below its top ${CALLOUT_TOP_MIN} px (centre ${Math.round(p.y - box.y)} px down)`);
}

document.body.innerHTML = `<div id="shell"><div data-box="layer" id="layer"></div><div id="mount"></div><div data-game-stage><div data-game-arena data-box="arena"></div></div></div>`;
const layerEl = document.getElementById("layer") as HTMLElement;
const root = createRoot(document.getElementById("mount")!);
const layerRef = { current: layerEl };
await act(async () => root.render(React.createElement(ComboCharge, { layer: layerRef })));
const mount = document.getElementById("mount")!;
check(mount.innerHTML === "", "no markup before a combo moment");
C.resetComboForTest();
forceFeelLive(false);
await act(async () => C.setCombo("skyline", 3));
check(mount.innerHTML === "", "off a live board (a demo, a replay): still no markup");
forceFeelLive(true);
C.resetComboForTest();
const frameEl = () => mount.querySelector<HTMLElement>(".feel-frame");
const callouts = () => played.filter((p) => (p.el as HTMLElement).classList.contains("feel-callout"));
played.length = 0;
await act(async () => C.setCombo("skyline", 3));
check(frameEl()?.dataset["level"] === "1" && frameEl()?.style.top === "60px" && frameEl()?.style.height === "551px", "×3: the frame charges (level 1) over the play area exactly");
check(mount.querySelector(".feel-callout-word")?.textContent === "CHARGED" && mount.querySelector(".feel-callout-times")?.textContent === "×3", "×3: CHARGED bursts");
check(callouts().length === 1 && callouts()[0]!.frames.some((f) => typeof f.transform === "string" && f.transform.includes("scale")), "the callout bursts (scale and fade) once");
check(callouts()[0]!.frames.at(-1)?.opacity === 0 && (callouts()[0]!.options.duration as number) <= 600, "…and is gone within about half a second");
check(mount.querySelector(".feel-callout")?.getAttribute("aria-hidden") === null && mount.querySelector(".feel-combo")?.getAttribute("aria-hidden") === "true", "hidden from screen readers");
await act(async () => C.setCombo("skyline", 5));
check(frameEl()?.dataset["level"] === "2" && mount.querySelector(".feel-callout-word")?.textContent === "SUPERCHARGED", "×5: SUPERCHARGED, level 2");
check(mount.querySelectorAll(".jz-arc").length === 0, "no arcs below the crackle level");
await act(async () => C.setCombo("skyline", 8));
check(frameEl()?.dataset["level"] === "3" && mount.querySelectorAll(".jz-arc").length === 2, `×8: OVERLOAD crackles with two arcs (${mount.querySelectorAll(".jz-arc").length})`);
await act(async () => C.setCombo("skyline", 12));
check(frameEl()?.dataset["level"] === "4" && mount.querySelectorAll(".jz-arc").length === 4 && mount.querySelector(".feel-callout-word")?.textContent === "LIGHTNING", "×12: LIGHTNING, four arcs");
played.length = 0;
await act(async () => C.setCombo("skyline", 0));
const fizz = played.find((p) => p.el === frameEl());
check(!!fizz && fizz.frames.length > 2 && fizz.frames.at(-1)?.opacity === 0, "a break: the charge drains with a fizz");
await act(async () => fizz?.finish());
check(frameEl()?.dataset["level"] === "0", "…to level 0");

{
  const { readFileSync } = await import("node:fs");
  const css = readFileSync(new URL("../src/lib/feel/feel.css", import.meta.url), "utf8");
  const frameRule = /\.feel-frame \{[^}]*\}/.exec(css)?.[0] ?? "";
  check(/overflow:\s*hidden/.test(frameRule), "the frame clips its arcs to the play area (never over the header or the thumb row)");
  check(/pointer-events:\s*none/.test(frameRule) && /\.feel-callout \{[^}]*pointer-events:\s*none/.test(css), "pointer-events none on the frame and the callout");
}

reduced = true;
played.length = 0;
C.resetComboForTest();
await act(async () => C.setCombo("skyline", 12));
const calm = callouts()[0];
check(!!calm && calm.frames.every((f) => f.transform === undefined), "reduced motion: the callout is a plain fade");
check(mount.querySelectorAll(".jz-arc").length === 0 && frameEl()?.dataset["level"] === "4", "reduced motion: the glow steps to its level, no arcs");
played.length = 0;
await act(async () => C.setCombo("skyline", 0));
const calmDrain = played.find((p) => p.el === frameEl());
check(!!calmDrain && calmDrain.frames.length === 2, "reduced motion: the drain is a plain fade");
reduced = false;
forceFeelLive(null);
await act(async () => root.unmount());
await win.happyDOM.close();

if (failures.length) {
  console.log(`feel-combo-check: FAIL (${failures.length} of ${failures.length + passes})`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`feel-combo-check: PASS (${passes} checks)`);
