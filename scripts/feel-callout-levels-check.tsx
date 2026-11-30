/**
 * feel-callout-levels-check (lane C, Joe 30 Nov 2026): the four combo callouts on a rising energy scale, and the one
 * crackle matched to the Championship trophy's. Presentation only; happy-dom, React, Element.animate recorded.
 *
 *  1. Styled by level, never by word: each callout carries its level (its place in the milestone table); every level
 *     style in feel.css is keyed on data-level and none on data-word, so renaming a word changes nothing.
 *  2. The four forms: level 1 cool cyan; level 2 white-cyan with its current shimmer; level 3 the heat colour (a
 *     molten face, the heat shimmer, flame tongues licking up off the letters' tops (never over the multiplier, each
 *     living and dying inside the callout), a heat haze above, a warm glow below, embers on varied paths); level 4
 *     yellow-white with fine crackle off the letters, redrawn while the word holds and gone after, and one quick flash.
 *  3. Timings: #531's table (the callout's 1.2 s) unchanged; placement keeps the word and its aura (embers, crackle)
 *     clear of the scoreboard rows (each pilot's bands) at every level.
 *  4. Reduced motion: colour only, no movement: no embers, crackle or flash in the markup, every level's motion
 *     stopped in feel.css.
 *  5. The crackle (lib/feel/crackle.ts), the trophy's look: fine (short segments, sharp turns), branching two levels
 *     (forks and sub-forks), a near-white core in a tight glow; the top edge still keeps to the very edge; the same
 *     seed, the same strike; the level-4 sparks start on the word's outline and leave it outward.
 *
 *   bun scripts/feel-callout-levels-check.tsx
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
// The window: 375 × 667 (the edge layer is fixed to it).
Object.defineProperty(win, "innerWidth", { configurable: true, writable: true, value: 375 });
Object.defineProperty(win, "innerHeight", { configurable: true, writable: true, value: 667 });

// Element.animate: a recording stand-in whose animations finish when asked.
type Played = { el: Element; frames: Keyframe[]; options: KeyframeAnimationOptions; finish: () => void };
const played: Played[] = [];
// On Element, so SVG strikes record too.
Object.defineProperty((win as unknown as { Element: { prototype: object } }).Element.prototype, "animate", {
  configurable: true,
  writable: true,
  value(this: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
    const a = { onfinish: null as null | (() => void), oncancel: null as null | (() => void), cancel() {}, finished: Promise.resolve() };
    played.push({ el: this, frames, options, finish: () => a.onfinish?.() });
    return a;
  },
});
// Boxes: the effects layer at the origin, the play area 375 × 551 at y 60 (under a 60 px header).
const BOXES: Record<string, { x: number; y: number; w: number; h: number }> = { layer: { x: 0, y: 0, w: 375, h: 667 }, header: { x: 0, y: 0, w: 375, h: 60 }, arena: { x: 0, y: 60, w: 375, h: 551 } };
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
const C2 = await import("../src/components/fx/ComboCharge");
const P = await import("../src/lib/feel/pilot");
const X = await import("../src/lib/feel/crackle");
const T = await import("../src/lib/feel/timings");
const React = await import("react");
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { readFileSync } = await import("node:fs");
const css = readFileSync(new URL("../src/lib/feel/feel.css", import.meta.url), "utf8");

/* 1. styled by level, never by word */
const levelRules = [...css.matchAll(/\.feel-callout\[data-([a-z]+)="([^"]*)"\]/g)].map((m) => m[1]);
check(levelRules.length >= 6 && levelRules.every((k) => k === "level"), `every callout style keys on data-level, none on data-word (${levelRules.length} rules)`);

document.body.innerHTML = `<div data-box="layer" id="layer"></div><div id="mount"></div><div data-game-frame-header data-box="header"></div><div data-game-stage><div data-game-arena data-box="arena"></div></div>`;
const root = createRoot(document.getElementById("mount")!);
const layerRef = { current: document.getElementById("layer") };
await act(async () => root.render(React.createElement(C2.ComboCharge, { layer: layerRef })));
forceFeelLive(true);
C.resetComboForTest();
const callout = () => document.querySelector<HTMLElement>(".feel-callout");
const steps: [number, number][] = [[3, 1], [5, 2], [8, 3], [12, 4]];
const seen: Record<number, { level: string; embers: number; sparks: number; flash: boolean }> = {};
for (const [n, level] of steps) {
  await act(async () => C.setCombo("skyline", n));
  await act(async () => new Promise((r) => setTimeout(r, 30)));
  const c = callout()!;
  seen[level] = { level: c.dataset["level"] ?? "", embers: c.querySelectorAll(".feel-callout-embers i").length, sparks: c.querySelectorAll(".feel-callout-crackle polyline.feel-strike-core").length, flash: !!c.querySelector(".feel-callout-flash") };
}
check(steps.every(([, l]) => seen[l]!.level === String(l)), `each milestone's callout carries its level (${steps.map(([, l]) => seen[l]!.level).join(", ")})`);
const word = M.COMBO_MILESTONES.map((m) => m.word);
check(steps.every(([n, l]) => M.COMBO_MILESTONES[l - 1]!.at === n) && word.length === 4, "the level is the milestone's place in the table (any word)");

/* 2. the four forms */
const rule = (sel: string) => [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => m[1]!.includes(sel)).map((m) => m[2]).join(";");
check(/var\(--jz-cyan\)/.test(rule('[data-level="1"] .feel-callout-word')) && !/animation/.test(rule('[data-level="1"] .feel-callout-word')), "level 1: cool cyan, a soft glow, calm (no motion)");
check(/--jz-white/.test(rule('[data-level="2"] .feel-callout-word')) && /feel-callout-current/.test(rule('[data-level="2"] .feel-callout-word::after')), "level 2: bright white-cyan, a shimmer of current along the letters");
check(/--jz-heat/.test(rule('[data-level="3"] .feel-callout-word')) && /feel-callout-heat/.test(rule('[data-level="3"] .feel-callout-word')) && /linear-gradient/.test(rule('[data-level="3"] .feel-callout-word::after')), "level 3: the heat colour, a molten face, a gentle heat shimmer");
check(seen[3]!.embers === C2.CALLOUT_EMBERS && seen[1]!.embers === 0 && seen[2]!.embers === 0 && seen[4]!.embers === 0, `level 3 alone: ${C2.CALLOUT_EMBERS} embers lifting off the word`);
{
  await act(async () => C.setCombo("skyline", 0));
  C.resetComboForTest();
  await act(async () => C.setCombo("skyline", 8));
  const embers = [...callout()!.querySelectorAll<HTMLElement>(".feel-callout-embers i")];
  const vals = (k: string) => new Set(embers.map((e) => e.style.getPropertyValue(k)));
  check(vals("--x").size === embers.length && vals("--d").size > 3 && vals("--rise").size > 3 && vals("--s").size > 3, "…each on its own place, path, pace and size (few, never a shower)");
  check(/feel-callout-ember /.test(rule(".feel-callout-embers i")) && /--jz-heat/.test(rule(".feel-callout-embers i")), "…fine warm sparks");
  const flames = [...callout()!.querySelectorAll<HTMLElement>(".feel-callout-flame")];
  const pct = (e: HTMLElement, k: string) => parseFloat(e.style.getPropertyValue(k));
  check(flames.length === C2.CALLOUT_FLAMES, `level 3: ${flames.length} flame tongues off the letters`);
  check(flames.every((e) => pct(e, "--x") / 100 < C2.CALLOUT_FLAME_GAP[0] || pct(e, "--x") / 100 > C2.CALLOUT_FLAME_GAP[1]), "…none over the top's middle, where the ×8 label sits");
  check(flames.every((e) => pct(e, "--d") + pct(e, "--f") <= T.CALLOUT_TOTAL_MS), `…each living and dying inside the callout's ${T.CALLOUT_TOTAL_MS} ms`);
  check(new Set(flames.map((e) => e.style.getPropertyValue("--h"))).size > 6 && flames.every((e) => pct(e, "--h") <= C2.CALLOUT_FLAME_EM[1]), "…short, each its own height, flicker and start");
  const flame = css.match(/\.feel-callout-flame \{([^}]*)\}/)?.[1] ?? "";
  const stops = [...callout()!.querySelectorAll<SVGStopElement>(".feel-callout-flame-defs stop")].map((e) => e.getAttribute("style") ?? "");
  check(/feel-callout-flame /.test(flame) && /1 both/.test(flame) && /--jz-heat/.test(stops.join()) && /--jz-white/.test(stops.join()), "…orange-gold at the base to a near-white tip, played once");
  check(new Set(flames.map((e) => e.getAttribute("viewBox"))).size === 1 && flames.every((e) => e.querySelectorAll("path").length === 2), "…each a tongue with its brighter core (no candles)");
  check(!!callout()!.querySelector(".feel-callout-haze") && /feel-callout-haze /.test(rule(".feel-callout-haze")) && !!callout()!.querySelector(".feel-callout-underglow") && /--jz-heat/.test(rule(".feel-callout-underglow")), "…a heat haze rippling above and a warm glow under the word");
  const ends = [rule(".feel-callout-haze"), rule(".feel-callout-underglow")].map((r) => r.match(/ ([\d.]+)s ease[\w-]* ([\d.]+)s/)!).map((m) => (parseFloat(m[1]!) + parseFloat(m[2]!)) * 1000);
  check(ends.every((ms) => ms <= T.CALLOUT_TOTAL_MS), `…both gone inside the callout (${ends.join(", ")} ms)`);
}
check([1, 2, 4].every((l) => !document.querySelector(`.feel-callout[data-level="${l}"] .feel-callout-flames`)), "the flames are level 3's alone");
check(/--jz-white/.test(rule('[data-level="4"] .feel-callout-word')) && /--jz-gold/.test(rule('[data-level="4"] .feel-callout-word')), "level 4: bright yellow-white");
check(seen[4]!.sparks >= C2.CALLOUT_SPARKS && seen[4]!.flash && seen[3]!.sparks === 0 && !seen[3]!.flash, `level 4 alone: crackle off the letters (${seen[4]!.sparks} bolts and forks) and one quick flash`);
check(/feel-callout-flash 0\.2s[^;]*1 both/.test(rule(".feel-callout-flash")), "…the flash plays once, quickly (0.2 s)");
{
  await act(async () => C.setCombo("skyline", 0));
  C.resetComboForTest();
  await act(async () => C.setCombo("skyline", 12));
  const first = callout()!.querySelector(".feel-callout-crackle")?.innerHTML;
  await act(async () => new Promise((r) => setTimeout(r, C2.CALLOUT_SPARK_EVERY_MS + 40)));
  const later = callout()!.querySelector(".feel-callout-crackle")?.innerHTML;
  check(!!first && !!later && first !== later, "…the crackle is redrawn while the word holds (it crackles)");
  await act(async () => new Promise((r) => setTimeout(r, T.FEEL_TIMINGS.callout.popInMs + T.FEEL_TIMINGS.callout.holdMs)));
  check(!callout()!.querySelector(".feel-callout-crackle"), "…and gone by the fade");
}

/* 3. timings and placement */
check(C2.CALLOUT_MS === T.CALLOUT_TOTAL_MS && T.CALLOUT_TOTAL_MS === 1200, "the callout keeps #531's 1.2 s");
{
  let clear = true;
  for (const game of ["breaker", "matchup", "skyline", "tripeaks", "numhunt"] as const) {
    const look = P.FEEL_PILOT_LOOK[game];
    const box = { x: 0, y: 60, w: 375, h: 551 };
    for (let level = 1; level <= 4; level++)
      for (const w of word) {
        const p = C2.calloutPlace(box, w, look, level);
        const half = (p.size * (C2.CALLOUT_EM_HIGH + 2 * (C2.CALLOUT_AURA_EM[level] ?? 0))) / 2;
        const top = box.y + box.h * look.hudTop;
        const foot = box.y + box.h * (1 - look.hudBottom);
        if (p.y - half < top + C2.CALLOUT_CLEAR - 0.5 || p.y + half > foot - C2.CALLOUT_CLEAR + 0.5) clear = false;
      }
  }
  check(clear, "every level's word and aura clear of each pilot's scoreboard rows");
  check(C2.CALLOUT_AURA_EM[3]! >= 0.5 && C2.CALLOUT_AURA_EM[4]! >= C2.CALLOUT_SPARK_REACH_EM[1], "the aura covers the embers' rise and the crackle's reach");
  check(C2.CALLOUT_FLAME_EM[1] * 1.15 - C2.CALLOUT_FLAME_SINK_EM + 0.12 <= C2.CALLOUT_AURA_EM[3]! && /bottom: calc\(100% - 0\.32em\)/.test(css) && C2.CALLOUT_FLAME_SINK_EM === 0.32 && 0.5 - 0.3 <= C2.CALLOUT_AURA_EM[3]!, "…and level 3's flames and haze above the word");
}

/* 4. reduced motion */
reduced = true;
await act(async () => C.setCombo("skyline", 0));
C.resetComboForTest();
for (const n of [3, 5, 8, 12]) {
  await act(async () => C.setCombo("skyline", n));
  await act(async () => new Promise((r) => setTimeout(r, 30)));
}
check(!document.querySelector(".feel-callout-embers, .feel-callout-crackle, .feel-callout-flash") && callout()!.dataset["level"] === "4", "reduced motion: each level's colours only, no embers, crackle or flash");
{
  await act(async () => C.setCombo("skyline", 0));
  C.resetComboForTest();
  await act(async () => C.setCombo("skyline", 8));
  check(callout()!.dataset["level"] === "3" && !document.querySelector(".feel-callout-flames, .feel-callout-haze, .feel-callout-underglow, .feel-callout-embers"), "…level 3 too: no flames, haze, glow or embers, the heat colour alone");
}
{
  const media = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)", css.indexOf("feel-callout-current")));
  check(/feel-callout-embers i/.test(media) && /feel-callout-flame,/.test(media) && /feel-callout-haze/.test(media) && /feel-callout-flash/.test(media) && /data-level="3"\] \.feel-callout-word/.test(media) && /data-level="2"\] \.feel-callout-word::after/.test(media), "…and every level's motion stopped in feel.css");
}
reduced = false;

/* 5. the crackle, the trophy's look */
{
  const seg: number[] = [];
  let forks = 0;
  let subForks = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const s = X.crackleStrike(seed * 7919, 375, 667, 1, X.CRACKLE_STEPS.lightning);
    for (const p of s.lines[0]!.slice(1).map((q, i) => Math.hypot(q.x - s.lines[0]![i]!.x, q.y - s.lines[0]![i]!.y))) seg.push(p);
    forks += s.lines.length - 1;
    if (s.lines.length > 1 + X.CRACKLE_STEPS.lightning.branchesMax) subForks++;
  }
  seg.sort((a, b) => a - b);
  const median = seg[Math.floor(seg.length / 2)]!;
  check(X.CRACKLE_LOOK.depth >= 6 && median <= 6, `fine: the main bolt in short segments (median ${median.toFixed(1)} px)`);
  check(forks / 60 >= 3 && subForks > 0, `branching two levels: ${(forks / 60).toFixed(1)} forks a strike, sub-forks on ${subForks} of 60`);
  const a = JSON.stringify(X.crackleStrike(42, 375, 667, 2));
  check(a === JSON.stringify(X.crackleStrike(42, 375, 667, 2)), "the same seed, the same strike");
  check(/\.feel-strike-core \{[^}]*--jz-white/.test(css) && /\.feel-strike-glow \{[^}]*stroke-width: 4;/.test(css), "a near-white core in a tight glow");
  let deepest = 0;
  for (let seed = 1; seed <= 200; seed++) for (const line of X.crackleStrike(seed * 31, 375, 667, 0, X.CRACKLE_STEPS.lightning).lines) for (const p of line) deepest = Math.max(deepest, p.y);
  check(deepest <= X.TOP_INWARD_MAX + X.TOP_BRANCH_MAX, `the top edge still keeps to the very edge (${Math.round(deepest)} px)`);
  // The screen-edge crackle keeps to a narrow band at its edge (Joe, 30 Nov 2026): every bolt, fork and sub-fork at most
  // EDGE_BAND (16 px) in from the screen's edge, on every side, both steps, at both phone sizes, so it never covers play.
  {
    let deepest = 0;
    let lines = 0;
    let strikes = 0;
    for (const [w, h] of [[375, 667], [390, 844]] as const)
      for (const step of [X.CRACKLE_STEPS.overload, X.CRACKLE_STEPS.lightning])
        for (let side = 0; side < 4; side++)
          for (let seed = 1; seed <= 150; seed++) {
            const st = X.crackleStrike(seed * 104729 + side, w, h, side, step);
            strikes++;
            lines += st.lines.length;
            for (const line of st.lines)
              for (const p of line) deepest = Math.max(deepest, side === 0 ? p.y : side === 1 ? w - p.x : side === 2 ? h - p.y : p.x);
          }
    check(X.EDGE_BAND === 16 && deepest <= X.EDGE_BAND, `the edge crackle stays in a ${X.EDGE_BAND} px band at the screen's edge, forks and sub-forks too (deepest ${deepest.toFixed(1)} px over ${strikes} strikes)`);
    check(lines / strikes >= 3, `…still branching inside it (${(lines / strikes).toFixed(1)} lines a strike)`);
  }
  const sparks = X.crackleSparks(7, 200, 40, 4, [12, 20]);
  const starts = sparks.filter((l, i, all) => i === 0 || !all.slice(0, i).some((o) => o.some((p) => p.x === l[0]!.x && p.y === l[0]!.y)));
  check(starts.every((l) => l[0]!.y === 0 || l[0]!.y === 40 || l[0]!.x === 0 || l[0]!.x === 200), "level 4's bolts start on the word's outline");
  check(sparks.some((l) => l.some((p) => p.y < -6 || p.y > 46)), "…and leave it outward");
  const tops = Array.from({ length: 40 }, (_, k) => X.crackleSparks(100 + k, 200, 40, 4, [12, 20])).flat().filter((l) => l[0]!.y === 0 && l.length > 2);
  check(tops.length > 0 && tops.every((l) => l[0]!.x < 200 * 0.31 || l[0]!.x > 200 * 0.69), `…never from the top's middle third, where the multiplier sits (${tops.length} top bolts)`);
}

await act(async () => root.unmount());
forceFeelLive(null);
await win.happyDOM.close();

if (failures.length) {
  console.log(`feel-callout-levels-check: FAIL (${failures.length} of ${failures.length + passes})`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`feel-callout-levels-check: PASS (${passes} checks)`);
