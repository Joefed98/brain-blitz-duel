/**
 * The game-feel kit, PR C3 (lane C, 29 Nov 2026): the heartbeat and the charge ramp. Presentation only.
 * navigator.vibrate is mocked in happy-dom (haptics-check proves the helper itself and its call sites).
 *
 *  1. The heartbeat: a pilot's tense run (its last life: High Rise, Breaker) beats at once and then once a second;
 *     a second life back, the run's end, or the round leaving the screen stops it; no other game beats; nothing
 *     with no live board or with Haptics off.
 *  2. The charge ramp: the combo charging past OVERLOAD (×8) and LIGHTNING (×12) plays `charge`, through the arcade
 *     observer and through the kit (Ascend); CHARGED and SUPERCHARGED don't; nothing off a live board.
 *
 *   bun scripts/feel-haptics-check.tsx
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
const calls: unknown[] = [];
Object.defineProperty(navigator, "vibrate", { configurable: true, writable: true, value: (p: unknown) => (calls.push(p), true) });
Object.defineProperty(win, "matchMedia", { configurable: true, writable: true, value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) });

const H = await import("../src/lib/haptics");
const F = await import("../src/lib/feel/feelHaptics");
const C = await import("../src/lib/feel/combo");
const { forceFeelLive } = await import("../src/lib/feel/live");
const { arcadeFeedback } = await import("../src/lib/fx/arcade");

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const beat = [...(H.HAPTIC_PATTERNS.heartbeat as readonly number[])];
const charge = [...(H.HAPTIC_PATTERNS.charge as readonly number[])];
const count = (p: number[]) => calls.filter((c) => same(c, p)).length;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const board = () => {
  document.body.innerHTML = `<div data-game-stage><div data-game-arena data-ascend-art><button id="disc"></button></div></div>`;
};
const fresh = () => {
  calls.length = 0;
  H.resetHapticsForTest();
  F.resetFeelHapticsForTest();
  C.resetComboForTest();
};

/* 1. the heartbeat */
board();
fresh();
const observe = arcadeFeedback({ game: "skyline" });
observe({ tick: 10, lives: 3 }, false);
check(calls.length === 0 && F.heartbeatRunning() === null, "High Rise with three lives: no heartbeat");
observe({ tick: 11, lives: 1 }, false);
check(count(beat) === 1 && F.heartbeatRunning() === "skyline", "High Rise on its last life: the heartbeat beats at once");
for (let t = 12; t < 20; t++) observe({ tick: t, lives: 1 }, false);
check(count(beat) === 1, "…once (not every frame)");
await wait(F.HEARTBEAT_MS + 150);
check(count(beat) === 2, `…then once a second (${count(beat)} beats after 1.15 s)`);
observe({ tick: 90, lives: 1 }, true);
check(F.heartbeatRunning() === null, "the run's end stops it");
await wait(F.HEARTBEAT_MS + 100);
check(count(beat) === 2, "…and no beat after it");

fresh();
const breaker = arcadeFeedback({ game: "breaker" });
breaker({ tick: 1, lives: 1, chain: 0 }, false);
check(count(beat) === 1, "Breaker's last ball: the heartbeat");
breaker({ tick: 2, lives: 2, chain: 0 }, false);
check(F.heartbeatRunning() === null, "a ball back: it stops");
breaker({ tick: 3, chain: 0 }, false);
check(F.heartbeatRunning() === null, "a level without lives: none");

fresh();
const other = arcadeFeedback({ game: "rally" });
other({ tick: 1, lives: 1 }, false);
check(calls.length === 0 && F.heartbeatRunning() === null, "a game outside the pilot: no heartbeat");

fresh();
observe({ tick: 1, lives: 1 }, false);
document.body.innerHTML = "";
await wait(F.HEARTBEAT_MS + 150);
check(F.heartbeatRunning() === null && count(beat) <= 1, "the round leaving the screen stops it");
board();

fresh();
H.setHapticsOn(false);
observe({ tick: 1, lives: 1 }, false);
check(calls.length === 0, "Haptics off: nothing");
H.setHapticsOn(true);
F.resetFeelHapticsForTest();

/* 2. the charge ramp */
fresh();
const gems = arcadeFeedback({ game: "matchup" });
for (const [tick, steps] of [[1, 3], [2, 5]] as const) gems({ tick, lastSteps: steps }, false);
check(count(charge) === 0, "CHARGED and SUPERCHARGED: no charge ramp");
gems({ tick: 3, lastSteps: 8 }, false);
check(count(charge) === 1, "OVERLOAD: the charge ramp");
await wait(200);
gems({ tick: 4, lastSteps: 12 }, false);
check(count(charge) === 2, "LIGHTNING: the charge ramp again");

fresh();
document.body.innerHTML = "";
gems({ tick: 5, lastSteps: 0 }, false);
gems({ tick: 6, lastSteps: 8 }, false);
check(count(charge) === 0, "no live board: no charge ramp");
board();

fresh();
const { gameFx } = await import("../src/lib/fx/kit");
forceFeelLive(true);
const disc = document.getElementById("disc")!;
await wait(200);
for (const n of [2, 4, 6, 8]) gameFx("combo", disc, { count: n, silent: true });
forceFeelLive(null);
check(count(charge) === 1, "Ascend through the kit: the charge ramp at OVERLOAD");

F.resetFeelHapticsForTest();
await win.happyDOM.close();
if (failures.length) {
  console.log(`feel-haptics-check: FAIL (${failures.length} of ${failures.length + passes})`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`feel-haptics-check: PASS (${passes} checks)`);
