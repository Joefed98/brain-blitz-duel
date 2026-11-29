/**
 * moments-countdown-check (lane B, 29 Nov 2026; display only; ~2 s, happy-dom, no browser). Proves the round intro's
 * 3-2-1 and GO (src/components/moments):
 *  1. The bolt's fill and the rings follow the second on the clock (3 → ⅓ and one ring, 2 → ⅔ and two, 1 → full and three),
 *     held (a late arrival or reload shows the right frame), the crackle only on 1.
 *  2. Without the rich moments (the celebrations off, reduced effects) the digit is drawn exactly as before.
 *  3. GO! is one layer on the body: pointer-events none (in the stylesheet and as a layer with no children that take
 *     input), gone in under half a second, never two at once, and it starts the surge; the surge refuses a second
 *     flash within a second, so one flash a round (the GO strike fires at the same instant: one flash event).
 *  4. The stylesheet has no keyframes (nothing to end hidden), no colour of its own, a reduced-motion block (no
 *     movement, a fade, the ring off), and the stage never takes a tap.
 *  5. RoundIntro still holds every line the countdown depends on: the cue, both haptics, the strike and the GO strike,
 *     INTRO_MS and the same delay formula in the GO release; the timing constants are unchanged.
 *
 *   bun scripts/moments-countdown-check.tsx
 */
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { Window } from "happy-dom";

const win = new Window({ url: "http://localhost/" });
Object.assign(globalThis, { window: win, document: win.document, HTMLElement: win.HTMLElement });
// The page's `setTimeout` is Bun's: happy-dom's window only needs to host the layer.

const { CountdownCharge, countdownLevel } = await import("../src/components/moments/CountdownCharge");
const { ringsLit } = await import("../src/components/moments/ChargeRing");
const { releaseGo, resetGoForTest, GO_TOTAL_MS, GO_HOLD_MS, GO_IN_MS, GO_OUT_MS } = await import("../src/components/moments/goRelease");
const { GO_RELEASE_GRACE_MS } = await import("../src/components/moments/useGoRelease");
const { SURGE_MIN_GAP_MS, resetSurgeForTest } = await import("../src/design/motifs/surge");
const { INTRO_MS, INTRO_COUNTDOWN_MS } = await import("../src/lib/duel/types");

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const css = readFileSync("src/components/moments/countdown.css", "utf8");
const bare = css.replace(/\/\*[\s\S]*?\*\//g, "");

// 1. The steps.
check(Math.abs(countdownLevel(3) - 1 / 3) < 1e-9 && Math.abs(countdownLevel(2) - 2 / 3) < 1e-9 && countdownLevel(1) === 1, "the bolt is a third, two thirds, full on 3, 2, 1");
check(countdownLevel(0) === 1 && countdownLevel(9) === 0, "the level is clamped outside 1–3");
check(ringsLit(3) === 1 && ringsLit(2) === 2 && ringsLit(1) === 3, "one, two, three rings lit on 3, 2, 1");
for (const s of [3, 2, 1]) {
  const html = renderToStaticMarkup(<CountdownCharge secondsLeft={s} rich />);
  check((html.match(/class="countdown-ring"/g) ?? []).length === 3, `${s}: three rings drawn`);
  check((html.match(/data-lit=""/g) ?? []).length === ringsLit(s), `${s}: ${ringsLit(s)} ring(s) lit`);
  check(html.includes(`data-count="${s}"`) && html.includes(`data-level="${countdownLevel(s).toFixed(2)}"`), `${s}: the stage carries its second and level`);
  check(html.includes(`>${s}</p>`) && html.includes("intro-countdown-number animate-countdown-number"), `${s}: the digit keeps its role and animation`);
  check((s === 1) === html.includes("data-crackle"), `${s}: the bolt crackles on 1 only`);
  check(!/role=|tabindex|<button|href=/.test(html), `${s}: nothing to tap or focus in the stage`);
  check((html.match(/aria-hidden="true"/g) ?? []).length >= 2, `${s}: the rings and the bolt are decorative`);
}

// 2. The digit exactly as before without the rich moments.
check(
  renderToStaticMarkup(<CountdownCharge secondsLeft={3} rich={false} />) === '<p class="intro-countdown-number animate-countdown-number">3</p>',
  "without the rich moments the digit is exactly the old markup",
);

// 3. GO!
resetGoForTest();
resetSurgeForTest();
check(!document.querySelector("[data-go-release]"), "no GO layer before GO");
const t0 = Date.now();
check(releaseGo(t0), "GO is released");
const layer = document.querySelector("[data-go-release]");
check(!!layer && layer.getAttribute("aria-hidden") === "true" && layer.parentElement === document.body, "GO is one decorative layer on the body");
check(layer?.textContent === "GO!", "the word is GO!");
check(!!document.querySelector(".jz-surge[data-on]"), "GO starts the surge");
releaseGo(t0 + 10);
check(document.querySelectorAll("[data-go-release]").length === 1, "a second release replaces the layer: never two");
check(document.querySelectorAll(".jz-surge").length === 1, "one surge layer");
// One flash a round: the motifs' own gap refuses a second surge inside a second.
resetSurgeForTest();
const { surge } = await import("../src/design/motifs/surge");
check(surge(5000) === true && surge(5000 + SURGE_MIN_GAP_MS - 1) === false && surge(5000 + SURGE_MIN_GAP_MS) === true, "the surge refuses a second flash within a second");
resetSurgeForTest();
await sleep(GO_HOLD_MS + 40);
check(document.querySelector("[data-go-release]")?.getAttribute("data-phase") === "2", "after the hold the word goes out");
await sleep(GO_TOTAL_MS - GO_HOLD_MS + 40);
check(!document.querySelector("[data-go-release]"), "the layer is gone after its time");
check(GO_TOTAL_MS < 500 && GO_IN_MS + (GO_HOLD_MS - GO_IN_MS) + GO_OUT_MS < 500, `GO! is under half a second (${GO_TOTAL_MS} ms)`);

// 4. The stylesheet.
check(!/@keyframes/.test(bare), "no keyframes: nothing in it can end hidden");
check(!/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/.test(bare), "no colour of its own: tokens only");
const goBlock = bare.match(/\.go-release \{[^}]*\}/)?.[0] ?? "";
check(/pointer-events:\s*none/.test(goBlock) && /position:\s*fixed/.test(goBlock), "the GO layer never takes a tap");
check(/\.countdown-stage \{[^}]*pointer-events:\s*none/.test(bare), "the stage never takes a tap");
const reduced = bare.slice(bare.indexOf("@media (prefers-reduced-motion: reduce)"));
check(reduced.includes(".go-release-ring") && /display:\s*none/.test(reduced) && /transform:\s*none/.test(reduced) && /opacity/.test(reduced), "reduced motion: no movement, a fade, the ring off");
check(!/transition[^;]*(width|height|top|left|margin|box-shadow|filter)/.test(bare), "transitions on opacity and transform only");

// 5. RoundIntro's own lines are untouched.
const intro = readFileSync("src/components/duel/RoundIntro.tsx", "utf8");
for (const line of ['fx.onCountdown(secondsLeft, theme)', 'haptic("tick")', 'haptic("go")', "countdownStrike(secondsLeft)", "goStrike()", "INTRO_MS - Math.max(0, now - startedAt)", "GO_STRIKE_GRACE_MS"])
  check(intro.includes(line), `RoundIntro still holds ${line}`);
check(intro.includes("useGoRelease(counting, startedAt, rich)") && intro.includes("<CountdownCharge"), "RoundIntro mounts the countdown and the GO release");
const hook = readFileSync("src/components/moments/useGoRelease.ts", "utf8");
check(hook.includes("INTRO_MS - Math.max(0, serverNow() - startedAt)") && hook.includes("window.setTimeout(fire, delay)"), "GO is timed to INTRO_MS on the shared clock, as the GO strike");
check(GO_RELEASE_GRACE_MS === 600 && intro.includes("GO_STRIKE_GRACE_MS = 600"), "the same grace as the GO strike");
check(INTRO_MS === 33_000 && INTRO_COUNTDOWN_MS === 3_000, "the intro's and the countdown's lengths are unchanged");
check(releaseGo.constructor.name === "Function", "releasing GO is synchronous: the round waits for nothing");

win.happyDOM.abort?.();
console.log(`${failures.length ? "FAIL" : "PASS"} moments-countdown-check: ${passes} checks passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
