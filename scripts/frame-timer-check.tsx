/**
 * The game timer's five colours (stage 2a PR 1, 29 Nov 2026; DESIGN.md "The game timer"; src/lib/gameFrame/timerColour.ts,
 * src/components/frame/timer.css, src/components/duel/TimerBar.tsx). No browser, ~1 s. Fails unless:
 *  1. the step is a pure function of the clock: four equal quarters of the round minus its last 10 s (steps 1 to 4, exact at
 *     every boundary in whole milliseconds), step 5 for exactly the last 10 s (10,000 ms and under), a round of 10 s or less
 *     step 5 throughout, never going back up as the clock runs down, all five steps used by a 90 s round;
 *  2. each step names its own token and tokens.css defines all five (`--jz-timer-1…5`), the timer's stylesheet uses each;
 *  3. in bar, ring and chip, in the header and in the panel, the markup keeps role="timer" and its spoken label, carries the
 *     step, has no text at all (no numbers), and pulses only while the round is live in its last 10 s;
 *  4. the colour never blends (no colour property in a transition in the timer's rules), the pulse animates opacity only and
 *     ends visible, and under reduced motion it stops on a steady, fully visible red;
 *  5. the old gold, destructive and digit rules are gone from the three shared stylesheets, and nothing still names them.
 *
 *   bun scripts/frame-timer-check.tsx
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";

import { TimerBar } from "../src/components/duel/TimerBar";
import { TimerLookContext, BAR_SECONDS_FROM_MS } from "../src/lib/gameFrame/headerStyle";
import { TIMER_FINAL_MS, TIMER_STEP_TOKEN, timerStep, type TimerStep } from "../src/lib/gameFrame/timerColour";

const ROOT = join(import.meta.dir, "..");
const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

// 1. The step.
check(TIMER_FINAL_MS === 10_000 && BAR_SECONDS_FROM_MS === 10_000, "the final stretch is 10 seconds");
for (const total of [90_000, 60_000, 120_000, 30_000, 20_000, 12_000, 10_001, 75_500]) {
  const span = total - TIMER_FINAL_MS;
  let last: TimerStep = 1;
  const seen = new Set<TimerStep>();
  let red = 0;
  for (let remaining = total; remaining >= 0; remaining -= 1) {
    const step = timerStep(remaining, total);
    if (step < last) {
      failures.push(`${total}: the step went back at ${remaining}`);
      break;
    }
    last = step;
    seen.add(step);
    if (step === 5) red += 1;
    if (step === 5 && remaining > TIMER_FINAL_MS) {
      failures.push(`${total}: red before the last 10 s (${remaining})`);
      break;
    }
    if (remaining <= TIMER_FINAL_MS && step !== 5) {
      failures.push(`${total}: not red inside the last 10 s (${remaining})`);
      break;
    }
    // The quarters' own boundaries, in integer maths: step = 1 + floor(4 * elapsed / span).
    if (remaining > TIMER_FINAL_MS) {
      const elapsed = total - remaining;
      const want = (Math.min(3, Math.floor((elapsed * 4) / span)) + 1) as TimerStep;
      if (step !== want) {
        failures.push(`${total}: step ${step}, wanted ${want} at ${remaining}`);
        break;
      }
    }
  }
  passes += 1;
  check(red === Math.min(total, TIMER_FINAL_MS) + 1, `${total}: exactly the last 10 s are red (${red} ms)`);
  if (total > TIMER_FINAL_MS + 3) check(seen.size === 5, `${total}: all five steps are used`);
}
const t = 90_000;
const q = (t - TIMER_FINAL_MS) / 4;
check(timerStep(t, t) === 1 && timerStep(t - q + 1, t) === 1, "the first quarter is step 1");
check(timerStep(t - q, t) === 2 && timerStep(t - 2 * q + 1, t) === 2, "the second quarter is step 2");
check(timerStep(t - 2 * q, t) === 3 && timerStep(t - 3 * q + 1, t) === 3, "the third quarter is step 3");
check(timerStep(t - 3 * q, t) === 4 && timerStep(TIMER_FINAL_MS + 1, t) === 4, "the fourth quarter is step 4");
check(timerStep(TIMER_FINAL_MS, t) === 5 && timerStep(1, t) === 5 && timerStep(0, t) === 5, "the last 10 s are step 5");
check(timerStep(5_000, 10_000) === 5 && timerStep(10_000, 10_000) === 5 && timerStep(3_000, 8_000) === 5, "a round of 10 s or less is all red");
check(timerStep(-5, t) === 5 && timerStep(Number.NaN, t) === 5, "a stray reading never throws and reads red");

// 2. Tokens.
const tokens = read("src/design/tokens.css");
const timerCss = read("src/components/frame/timer.css");
const timerRules = timerCss.replace(/\/\*[\s\S]*?\*\//g, "");
for (const step of [1, 2, 3, 4, 5] as const) {
  check(TIMER_STEP_TOKEN[step] === `--jz-timer-${step}`, `step ${step} names --jz-timer-${step}`);
  check(new RegExp(`${TIMER_STEP_TOKEN[step]}:\\s*#[0-9A-Fa-f]{6}`).test(tokens), `tokens.css defines ${TIMER_STEP_TOKEN[step]}`);
  check(timerCss.includes(`var(${TIMER_STEP_TOKEN[step]})`), `timer.css uses ${TIMER_STEP_TOKEN[step]}`);
}
check(!/--jz-(gold|red|loss)\b/.test(timerRules), "the timer never uses gold, --jz-red or --jz-loss");
check(!/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/.test(timerRules), "timer.css holds no raw colour");

// 3. Markup in every look and place.
type Look = "bar" | "ring" | "chip";
for (const kind of ["bar", "ring", "chip"] as Look[]) {
  for (const place of ["header", "panel"] as const) {
    const draw = (msRemaining: number, active: boolean) =>
      renderToStaticMarkup(
        <TimerLookContext.Provider value={{ kind, place }}>
          <TimerBar msRemaining={msRemaining} totalMs={90_000} active={active} />
        </TimerLookContext.Provider>,
      );
    const tag = `${kind} in the ${place}`;
    const cases: Array<[number, TimerStep]> = [[90_000, 1], [60_000, 2], [40_000, 3], [20_000, 4], [9_000, 5], [0, 5]];
    for (const [ms, step] of cases) {
      const html = draw(ms, true);
      check(/role="timer"/.test(html) && new RegExp(`aria-label="${Math.ceil(ms / 1000)} seconds remaining"`).test(html), `${tag}: role and spoken label at ${ms}`);
      check(html.includes(`data-timer-step="${step}"`), `${tag}: step ${step} at ${ms}`);
      check(html.includes(`data-timer-look="${kind}"`) && html.includes(`data-timer-place="${place}"`), `${tag}: look and place hooks`);
      check(html.replace(/<[^>]*>/g, "") === "", `${tag}: no text, so no numbers, at ${ms}`);
      check(!/fx-timer|game-timer-seconds/.test(html), `${tag}: no old class names at ${ms}`);
    }
    check(draw(9_000, true).includes("data-timer-pulse"), `${tag}: pulses while live in the last 10 s`);
    check(!draw(9_000, false).includes("data-timer-pulse"), `${tag}: no pulse once the round is not live`);
    check(!draw(0, true).includes("data-timer-pulse"), `${tag}: no pulse at 0`);
    check(!draw(40_000, true).includes("data-timer-pulse"), `${tag}: no pulse before the last 10 s`);
  }
}

// 4. The CSS: no colour in a transition, an opacity-only pulse that ends visible, a steady red under reduced motion.
check(!/transition[^;{}]*\b(all|color|background(-color)?|stroke|fill)(?![-\w])/.test(timerRules) && /transition:\s*stroke-dashoffset 100ms linear/.test(timerRules), "the timer's colour is in no transition (it steps, never blends)");
const keyframes = /@keyframes frame-timer-pulse\s*\{([\s\S]*?)\n\}/.exec(timerCss)?.[1] ?? "";
check(keyframes.length > 0 && /opacity/.test(keyframes) && !/(transform|filter|width|height|color)/.test(keyframes), "the pulse animates opacity only");
check(/0%,\s*100%\s*\{\s*opacity:\s*1;/.test(keyframes), "the pulse starts and ends fully visible");
const reduced = /@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?)\n\}/.exec(timerCss)?.[1] ?? "";
check(/animation:\s*none/.test(reduced) && /opacity:\s*1/.test(reduced), "reduced motion: a steady, fully visible red");
check(/\[data-timer-pulse\]/.test(timerCss) && /animation:\s*frame-timer-pulse 1s/.test(timerCss), "the pulse runs once a second");
const fx = read("src/polish-layout/game-fx.css");
check(/\.game-timer-bar-fill\.is-smooth,\s*\.game-timer-chip-fill\.is-smooth\s*\{\s*transition:\s*transform 100ms linear;/.test(fx), "the fill's only transition is its scale");

// 5. The old rules and names are gone.
const frameCss = read("src/polish-layout/game-frame.css");
const styles = read("src/styles.css");
check(!/game-timer-seconds/.test(frameCss + fx), "no digit rule is left in game-frame.css or game-fx.css");
check(!/\.game-timer[^{]*\{[^}]*--jz-gold/.test(fx + frameCss) && !/timer-ring-fill\s*\{[^}]*(gold|category-accent|destructive)/.test(fx + frameCss + styles), "no gold, accent or destructive ring or fill is left");
const walk = (dir: string, out: string[] = []): string[] => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|css)$/.test(name)) out.push(p);
  }
  return out;
};
const stale = walk(join(ROOT, "src")).filter((p) => /fx-timer-(pulse|critical|ring)|game-timer-seconds/.test(readFileSync(p, "utf8")));
check(stale.length === 0, `nothing in src names the old timer classes (${stale.map((p) => p.slice(ROOT.length + 1)).join(", ")})`);

if (failures.length) {
  for (const f of failures.slice(0, 40)) console.log(`  - ${f}`);
  console.log(`FAIL: frame-timer-check: ${failures.length} of ${failures.length + passes}`);
  process.exit(1);
}
console.log(`PASS: frame-timer-check: five colours stepped from the clock, colour only in bar, ring and chip, the red last ten seconds and its steady reduced-motion form (${passes} assertions)`);
process.exit(0);
