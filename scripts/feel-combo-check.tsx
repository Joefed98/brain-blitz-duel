/**
 * The game-feel kit, PR C2 (lane C, 29 Nov 2026): the milestone callouts and the charging frame. Presentation only.
 *
 *  1. The table: ×3 CHARGED, ×5 SUPERCHARGED, ×8 OVERLOAD, ×12 LIGHTNING (Joe's decision), levels and crossings.
 *  2. The store: rises burst the milestone passed (a jump past two shows the higher), levels step, a fall drains, an
 *     idle Gemstone or Ascend combo drains after its time, the arcade observer reads each pilot's own combo (and only
 *     the pilots'), a run's end drains, and Ascend's wrong tap breaks its combo through the kit.
 *  3. The look (Joe's review of 29 Nov 2026): every pilot's callout anchor sits in its play area, clear of the game's
 *     scoreboard rows, and every word fits on one line at the burst's peak on a 375 px phone; the frame is inset below
 *     (and above) those rows; the crackle is jagged and irregular (no regular saw-tooth), inside the frame, flickers
 *     briefly and is redrawn at irregular gaps; the callout's gold lettering has a dark outline, a soft dark glow and a
 *     faint dark band. ComboCharge in happy-dom (React): no markup at all until a live combo moment and none off a
 *     live board; the frame's level follows the combo; each milestone's word bursts once at the pilot's anchor; the
 *     crackle from the third level (gold at the fourth), never under reduced motion; reduced motion fades the callout
 *     and drains with a plain fade; the drain returns the frame to 0.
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
const { calloutPlace, frameBox, CALLOUT_CLEAR, CALLOUT_EM_HIGH, CALLOUT_EM_PER_LETTER, CALLOUT_PEAK_SCALE } = await import("../src/components/fx/ComboCharge");
const P = await import("../src/lib/feel/pilot");
const X = await import("../src/lib/feel/crackle");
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
// Phone play areas at 375 × 667 (measured on the live screens): each pilot's box.
const PHONE: Record<string, { x: number; y: number; w: number; h: number }> = {
  breaker: { x: 29, y: 60, w: 317, h: 591 },
  matchup: { x: 26, y: 60, w: 322, h: 591 },
  skyline: { x: 31, y: 60, w: 314, h: 591 },
  tripeaks: { x: 29, y: 60, w: 317, h: 591 },
  numhunt: { x: 12, y: 184, w: 351, h: 455 },
};
check(Object.keys(P.FEEL_PILOT_LOOK).sort().join() === [...P.FEEL_PILOT_GAMES].sort().join(), "every pilot has its own look (callout anchor and scoreboard insets)");
for (const game of P.FEEL_PILOT_GAMES) {
  const look = P.FEEL_PILOT_LOOK[game];
  const box = PHONE[game]!;
  check(look.calloutAt > look.hudTop && look.calloutAt < 1 - look.hudBottom, `${game}: its anchor (${look.calloutAt}) lies between its scoreboard rows`);
  const f = frameBox(box, look);
  check(Math.abs(f.y - (box.y + box.h * look.hudTop)) <= 0.5 && Math.abs(f.y + f.h - (box.y + box.h * (1 - look.hudBottom))) <= 0.5, `${game}: the frame is inset below (and above) its scoreboard rows`);
  for (const word of ["CHARGED", "SUPERCHARGED", "OVERLOAD", "LIGHTNING"]) {
    const p = calloutPlace(box, word, look);
    const width = p.size * word.length * CALLOUT_EM_PER_LETTER * CALLOUT_PEAK_SCALE;
    const half = (p.size * CALLOUT_EM_HIGH) / 2;
    check(width <= box.w - 32 + 0.5 && p.size >= 18, `${game} ${word}: fits the play area on one line at the burst's peak (${Math.round(width)} of ${box.w} px)`);
    check(p.y - half >= f.y + CALLOUT_CLEAR - 0.5 && p.y + half <= f.y + f.h - CALLOUT_CLEAR + 0.5, `${game} ${word}: clear of the scoreboard rows`);
  }
}
check(Math.abs(calloutPlace(PHONE["breaker"]!, "CHARGED", P.FEEL_PILOT_LOOK.breaker).y - (60 + 591 * 0.62)) < 1, "Breaker: the callout in the open court between the bricks and the paddle");
check(Math.abs(calloutPlace(PHONE["skyline"]!, "CHARGED", P.FEEL_PILOT_LOOK.skyline).y - (60 + 591 * 0.3)) < 1, "High Rise: the callout in the sky");

// The crackle.
{
  const W = 317;
  const Hh = 547;
  const lengths: number[] = [];
  let offside = 0;
  let pointsInside = true;
  const flickers = new Set<number>();
  const gaps = new Set<number>();
  for (let seed = 1; seed <= 200; seed++) {
    const st = X.crackleStrike(seed * 7919, W, Hh);
    flickers.add(st.ms);
    gaps.add(X.crackleGap(seed, seed % 2 === 0));
    for (const line of st.lines) for (const p of line) if (p.x < 0 || p.y < 0 || p.x > W || p.y > Hh) pointsInside = false;
    const main = st.lines[0]!;
    const segs = main.slice(1).map((p, i) => Math.hypot(p.x - main[i]!.x, p.y - main[i]!.y));
    const mean = segs.reduce((a, b) => a + b, 0) / segs.length;
    const sd = Math.sqrt(segs.reduce((a, b) => a + (b - mean) ** 2, 0) / segs.length);
    lengths.push(sd / mean);
    // A saw-tooth alternates sides at a fixed height; real crackle's turns go either way, by any amount.
    let same = 0;
    for (let i = 2; i < main.length; i++) {
      const a = main[i - 2]!, b = main[i - 1]!, c = main[i]!;
      const turn = Math.sign((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x));
      const prev = i > 2 ? Math.sign((a.x - main[i - 3]!.x) * (b.y - a.y) - (a.y - main[i - 3]!.y) * (b.x - a.x)) : -turn;
      if (turn === prev) same++;
    }
    if (same > 0) offside++;
  }
  check(lengths.every((r) => r > 0.15), "crackle: irregular segments (their lengths vary on every strike)");
  check(offside > 190, `crackle: no regular saw-tooth (turns run the same way twice in ${offside} of 200 strikes)`);
  check(pointsInside, "crackle: every point inside the frame");
  check([...flickers].every((ms) => ms >= 150 && ms <= 270) && flickers.size > 20, "crackle: each strike flickers briefly (150–270 ms), lengths vary");
  check(gaps.size > 30, "crackle: redrawn at irregular gaps");
  const a = X.crackleStrike(42, W, Hh);
  const b = X.crackleStrike(42, W, Hh);
  check(JSON.stringify(a) === JSON.stringify(b), "crackle: the same seed draws the same strike");
}
{
  const { readFileSync } = await import("node:fs");
  const css = readFileSync(new URL("../src/lib/feel/feel.css", import.meta.url), "utf8");
  const word = /\.feel-callout-word \{[^}]*\}/.exec(css)?.[0] ?? "";
  check(/color:\s*var\(--jz-gold\)/.test(word), "the callout keeps the gold Joulz lettering");
  check((word.match(/var\(--jz-bg\)/g) ?? []).length >= 8 && /0 0 18px/.test(word), "the callout has a dark outline and a soft dark glow");
  check(/\.feel-callout::before \{[^}]*radial-gradient/.test(css), "the callout has a faint dark band behind the line");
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
{
  const f = frameBox(BOXES["arena"]!, P.FEEL_PILOT_LOOK.skyline);
  check(frameEl()?.dataset["level"] === "1" && frameEl()?.style.top === `${f.y}px` && frameEl()?.style.height === `${f.h}px`, `×3: the frame charges (level 1) over the play area below High Rise's scoreboard bar (top ${frameEl()?.style.top})`);
  const c = mount.querySelector<HTMLElement>(".feel-callout");
  const p = calloutPlace(BOXES["arena"]!, "CHARGED", P.FEEL_PILOT_LOOK.skyline);
  check(Math.abs(parseFloat(c?.style.top ?? "0") - p.y) < 0.5, `×3: the callout at High Rise's anchor (${c?.style.top})`);
}
check(mount.querySelector(".feel-callout-word")?.textContent === "CHARGED" && mount.querySelector(".feel-callout-times")?.textContent === "×3", "×3: CHARGED bursts");
check(callouts().length === 1 && callouts()[0]!.frames.some((f) => typeof f.transform === "string" && f.transform.includes("scale")), "the callout bursts (scale and fade) once");
check(callouts()[0]!.frames.at(-1)?.opacity === 0 && (callouts()[0]!.options.duration as number) <= 600, "…and is gone within about half a second");
check(mount.querySelector(".feel-callout")?.getAttribute("aria-hidden") === null && mount.querySelector(".feel-combo")?.getAttribute("aria-hidden") === "true", "hidden from screen readers");
await act(async () => C.setCombo("skyline", 5));
check(frameEl()?.dataset["level"] === "2" && mount.querySelector(".feel-callout-word")?.textContent === "SUPERCHARGED", "×5: SUPERCHARGED, level 2");
check(mount.querySelectorAll(".feel-crackle").length === 0, "no crackle below its level");
await act(async () => C.setCombo("skyline", 8));
const strikesSeen = new Set<string>();
for (let i = 0; i < 12; i++) {
  await act(async () => new Promise((r) => setTimeout(r, 60)));
  for (const g of mount.querySelectorAll(".feel-strike polyline.feel-strike-core")) strikesSeen.add(g.getAttribute("points") ?? "");
}
check(frameEl()?.dataset["level"] === "3" && mount.querySelector(".feel-crackle")?.getAttribute("data-tone") === null, "×8: OVERLOAD crackles in cyan");
check(strikesSeen.size >= 3, `×8: strikes come and go, each drawn anew (${strikesSeen.size} different in 0.7 s)`);
check(mount.querySelectorAll(".feel-strike").length <= X.CRACKLE_MAX && mount.querySelectorAll(".jz-arc").length === 0, "at most CRACKLE_MAX strikes at once, no zig-zag arcs");
check(played.some((p) => (p.el as Element).classList?.contains("feel-strike") && p.frames.at(-1)?.opacity === 0), "each strike flickers and ends gone");
await act(async () => C.setCombo("skyline", 12));
check(frameEl()?.dataset["level"] === "4" && mount.querySelector(".feel-crackle")?.getAttribute("data-tone") === "gold" && mount.querySelector(".feel-callout-word")?.textContent === "LIGHTNING", "×12: LIGHTNING, the crackle gold");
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
check(mount.querySelectorAll(".feel-crackle").length === 0 && frameEl()?.dataset["level"] === "4", "reduced motion: the glow steps to its level, no crackle");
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
