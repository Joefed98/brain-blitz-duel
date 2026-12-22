# Clock, preferences and accessibility

[Implementation plan](PLAN.md) · [Check index](CHECKS.md)

The setting is shared with the desktop panel. The time source, spoken seconds, warning cues and reduced-motion safeguards must survive a change of renderer.

## scripts/frame-timer-check.tsx · 546142874

Load the actual timer, settings context and step rules used by the assertions.

[L20–31](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/frame-timer-check.tsx#L20-L31)

````tsx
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
````

Preserve millisecond boundaries, all five steps, short rounds and zero. The proposed final sweep changes only visual progress.

[L33–79](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/frame-timer-check.tsx#L33-L79)

````tsx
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
````

Keep the five design tokens and prevent stray colours in timer paint. Review the gold exclusion for treatment B.

[L81–91](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/frame-timer-check.tsx#L81-L91)

````tsx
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
````

**Conflict.** All looks in both places must currently have empty text. Keep the role, label, step and placement coverage. Visible digits invalidate the empty-text assertion even when hidden from assistive technology.

[L93–111](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/frame-timer-check.tsx#L93-L111)

````tsx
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
````

Gate the pulse to a live positive final interval. Keep the existing timing if the arc pulses.

[L112–118](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/frame-timer-check.tsx#L112-L118)

````tsx
    }
    check(draw(9_000, true).includes("data-timer-pulse"), `${tag}: pulses while live in the last 10 s`);
    check(!draw(9_000, false).includes("data-timer-pulse"), `${tag}: no pulse once the round is not live`);
    check(!draw(0, true).includes("data-timer-pulse"), `${tag}: no pulse at 0`);
    check(!draw(40_000, true).includes("data-timer-pulse"), `${tag}: no pulse before the last 10 s`);
  }
}
````

Restrict motion to the intended property and stop it for reduced motion. Removing Bar and Chip also affects the transform test.

[L120–129](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/frame-timer-check.tsx#L120-L129)

````tsx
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
````

Guard against obsolete colour and digit rules across the source tree. Do not resurrect stale classes.

[L131–145](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/frame-timer-check.tsx#L131-L145)

````tsx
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
````

## scripts/game-controls-check.ts · 546142874

Keep settings out of simulation, grading and replay. Preserve desktop input gating in the shared shell.

[L38–39](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/game-controls-check.ts#L38-L39)

````tsx
const F = await import("../src/config/gameFrameConfig");
const H = await import("../src/lib/gameFrame/headerStyle");
````

[L78–88](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/game-controls-check.ts#L78-L88)

````tsx
const presentation = /gameControls|gameFrame\/arena|gameFrame\/headerStyle|gameFrameConfig/;
for (const f of files) {
  const rel = f.slice(ROOT.length + 1);
  const sim = (rel.startsWith("src/lib/arcade/") && !/renderer|\.tsx$/.test(rel)) || /\.server\.ts$/.test(rel) || /src\/lib\/duel\/(grade|replay|tapLog|scoring)/.test(rel);
  if (sim) check(!presentation.test(readFileSync(f, "utf8")), `${rel}: a sim, replay, grader or server file reads the controls, the arena or the header style`);
}
const stage = readFileSync(join(ROOT, "src/components/puzzles/ArcadeCanvasStage.tsx"), "utf8");
check(/hoverAims = useContext\(ControlSchemeContext\) !== "drag"/.test(stage) && /props\.hover && hoverAims/.test(stage), "ArcadeCanvasStage gates only hover aiming on the scheme");
const shell = readFileSync(join(ROOT, "src/components/duel/PhoneShell.tsx"), "utf8");
check(/GameKeysOff\.Provider value=\{scheme === "mouse" \|\| scheme === "drag"\}/.test(shell), "GameLayout gates only the keys on the scheme");
check(/layoutMode === "desktop" \? chosen : null/.test(shell), "schemes apply on a computer only");
````

**Conflict on retirement.** Pin the exact three choices, labels and Bar default.

[L91–96](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/game-controls-check.ts#L91-L96)

````tsx
const cfg = readFileSync(join(ROOT, "src/config/gameFrameConfig.ts"), "utf8");
check((cfg.match(/export const DEFAULT_GAME_TIMER: GameTimer = "\w+";/g) ?? []).length === 1, "the default game timer is one line");
check(JSON.stringify(F.GAME_TIMERS) === JSON.stringify(["bar", "ring", "chip"]), `the choices are Bar, Ring and Chip (${F.GAME_TIMERS})`);
check(F.DEFAULT_GAME_TIMER === "bar", "the default is the bar");
for (const s of F.GAME_TIMERS) check(Boolean(F.GAME_TIMER_LABEL[s]), `${s}: a label`);
check(H.gameTimerNow() === F.DEFAULT_GAME_TIMER, "with nothing chosen, the default");
````

Exercise a persisted Ring choice, invalid writes, fallback for obsolete values and the check override.

[L97–104](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/game-controls-check.ts#L97-L104)

````tsx
H.setGameTimer("ring");
check(H.gameTimerNow() === "ring" && store.get(H.GAME_TIMER_KEY) === "ring", "a choice is kept on the device");
H.setGameTimer("digital" as never);
check(H.gameTimerNow() === "ring", "a choice not offered is refused");
store.set(H.GAME_TIMER_KEY, "digital");
check(H.gameTimerNow() === F.DEFAULT_GAME_TIMER, "a stored choice no longer offered reads as the default");
const hs = readFileSync(join(ROOT, "src/lib/gameFrame/headerStyle.ts"), "utf8");
check(/checkOverride<string>\("__DUELZ_GAME_TIMER__"\)/.test(hs), "stand-ins only through checkOverride");
````

Keep the legacy ten-second constant and clock formatter under review. Retain timer semantics.

[L105–108](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/game-controls-check.ts#L105-L108)

````tsx
check(H.BAR_SECONDS_FROM_MS === 10_000, "the bar shows its seconds in the last 10 s");
check(H.clockText(52) === "0:52" && H.clockText(125) === "2:05", "the chip's clock reads m:ss");
const tb = readFileSync(join(ROOT, "src/components/duel/TimerBar.tsx"), "utf8");
check(/role="timer"/.test(tb) && /aria-label=/.test(tb), "the timer keeps its role and accessible label in every look");
````

## scripts/appearance-check.tsx · 546142874

Keep Appearance and its theme choices intact when removing the separate timer field.

[L96–99](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/appearance-check.tsx#L96-L99)

````tsx
// Changed with Joe's approval, 14 Nov 2026 (routine consequence of the settings sheet becoming /settings): the page's body.
const sheet = readFileSync("src/components/settings/SettingsPage.tsx", "utf8");
check(/<Group title="Appearance"/.test(sheet) && /APPEARANCE_OPTIONS/.test(sheet), "Settings draws Appearance");
check(A.APPEARANCE_OPTIONS.map((o) => o.label).join() === "Dark,Light,Match my device", "its three choices, Dark first");
````

Verify the game stays dark when the app uses its light theme.

[L148–166](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/appearance-check.tsx#L148-L166)

````tsx
            document.documentElement.removeAttribute("data-theme");
            new Function(boot)();
            return document.documentElement.getAttribute("data-theme");
          },
          [A.APPEARANCE_KEY, A.APPEARANCE_BOOT] as const,
        );
        check(t === (scheme === "light" ? "light" : null), `Match my device on a ${scheme} device draws ${scheme} (${t})`);
      }
    await context.close();
  }
  for (const name of ["answer reveal (puzzle)", "answer reveal (arcade)"]) {
    const { context, page } = await openThemeScreen(browser, server.origin, { ...named(name), globals: { __harnessTheme: "light" } }, viewport);
    const got = await page.evaluate(probe(".game-screen"), ".game-screen");
    check(
      got?.theme === "light" && got.bg === "#04060C" && got.text === "#EEF2FF" && got.apText === "rgb(238, 242, 255)" && got.edge === "#070709", // Changed with Joe's approval, 21 Nov 2026
      `${name} in light: the game screen stays dark (${JSON.stringify(got)})`,
    );
    await context.close();
  }
````

## scripts/app-shell-check.ts · 546142874

Preserve the settings page and sound controls beside Appearance.

[L277–281](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/app-shell-check.ts#L277-L281)

````tsx
      await page.getByRole("heading", { level: 1, name: "Settings" }).waitFor({ timeout: 30_000 });
      check(new URL(page.url()).pathname === "/settings", `Profile: the gear opens the settings (${new URL(page.url()).pathname})`);
      check((await page.locator("[data-settings-page] [data-sound-controls]").count()) === 1, "Settings: the sound controls");
      await page.locator("[data-settings-back]").click();
      await page.getByRole("heading", { level: 1, name: "You" }).waitFor({ timeout: 30_000 }); // Changed with Joe's approval, 22 Nov 2026
````

## scripts/game-catalogue-check.ts · 546142874

Keep all definition fields, including showTimer and limits, aligned with the registry. No timing changes.

[L40–63](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/game-catalogue-check.ts#L40-L63)

````tsx
check(isDeepStrictEqual(catalogue.PUZZLE_TYPES, registryTypes), "PUZZLE_TYPES: the registry's ids in the registry's order");
check(isDeepStrictEqual(Object.keys(registry.PUZZLE_REGISTRY), registryTypes), "PUZZLE_REGISTRY keeps the order");
const FIELDS = ["name", "category", "timeLimitMs", "revealMs", "arcadeRun", "showTimer", "revealHeading", "retired", "theme", "desktop"] as const;
for (const type of [...registryTypes, ...REMOVED_PUZZLE_TYPES] as PuzzleType[]) {
  const full = registry.puzzleDef(type) as unknown as Record<string, unknown>;
  const info = catalogue.puzzleInfo(type) as unknown as Record<string, unknown>;
  for (const field of FIELDS) check(isDeepStrictEqual(info[field], full[field]), `${type}: catalogue ${field} = registry ${field}`);
  check(catalogue.puzzleName(type) === registry.puzzleName(type), `${type}: puzzleName`);
  const puzzle = { type } as PuzzleData;
  const stamped = { type, timeLimitMs: 77_000 } as unknown as PuzzleData;
  for (const p of [puzzle, stamped]) {
    // The registry's own definition-driven figures (prepMs and durationMs hooks), worked out here from the full definition.
    const prep = (full["prepMs"] as ((x: PuzzleData) => number) | undefined)?.(p) ?? 0;
    const duration = (full["durationMs"] as ((x: PuzzleData) => number) | undefined)?.(p) ?? prep + catalogue.puzzleTimeLimitMs(p);
    check(catalogue.puzzlePrepMs(p) === prep, `${type}: puzzlePrepMs`);
    check(catalogue.puzzleDurationMs(p) === duration, `${type}: puzzleDurationMs`);
  }
  if (catalogue.isLiveType(type)) {
    const instructions = (registry.PUZZLE_REGISTRY[type] as { instructions: { goal: string } }).instructions;
    check(catalogue.puzzleGoal(type) === instructions.goal, `${type}: the catalogue's GOAL line is the intro's`);
  } else {
    check(catalogue.puzzleGoal(type) === "", `${type}: a deleted game has no GOAL line`);
  }
}
````

## scripts/shared-fx-check.tsx · 546142874

Keep exactly one timer role when rendering the final seconds.

[L25–25](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/shared-fx-check.tsx#L25-L25)

````tsx
assert.equal(renderToStaticMarkup(<TimerBar active totalMs={60000} msRemaining={5000} />).match(/role="timer"/g)?.length, 1);
````

## scripts/sound-controls-check.tsx · 546142874

Maintain phone width budgets and keep round music outside TimerBar.

[L16–23](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/sound-controls-check.tsx#L16-L23)

````tsx
assert.equal((controls.match(/aria-label="(?:Effects|Music): 100%"/g) ?? []).length, 2);
assert.equal((controls.match(/h-9 w-\[52px\][^"]*before:-inset-y-1/g) ?? []).length, 2);
assert.match(controls, /h-9 w-\[104px\]/);
assert.doesNotMatch(controls, /Music in puzzle rounds/);
for (const width of [375, 390]) {
  assert.ok(width - 8 - 104 - 8 >= 255, "game header retains flexible text space");
  assert.ok(width - 40 - 104 - 8 >= 223, "lobby/practice text space");
}
````

[L70–71](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/sound-controls-check.tsx#L70-L71)

````tsx
const timer = readFileSync("src/components/duel/TimerBar.tsx", "utf8");
assert.doesNotMatch(timer, /RoundMusic/, "the timer bar never owns round music");
````

## scripts/moments-decisions-check.ts · 546142874

Preserve the menu sound hooks and the arcade run-over cue when reorganising TimerBar.

[L184–186](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/moments-decisions-check.ts#L184-L186)

````tsx
  ["N141", "src/components/duel/GameMenu.tsx", 'playCueSlot("moment.menu.switch")'],
  ["N141", "src/components/duel/GameMenu.tsx", '"data-no-ui-sound": ""'],
  ["N176", "src/components/duel/TimerBar.tsx", 'playCueSlot("moment.arcade.runOver")'],
````

[L209–217](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/moments-decisions-check.ts#L209-L217)

````tsx
];
for (const [n, path, text] of SITES) check(src(path).includes(text), `${n}: ${path} has ${text}`);
check(!/navigator\.vibrate|haptic\(/.test(src("src/lib/fx/endLines.ts") + src("src/components/rated/RatedBetween.tsx") + src("src/lib/feel/overcharge.ts")), "no new haptic call in the files this adds or touches for sound only");
check(src("src/components/duel/PodiumCelebrations.tsx").includes('soundCue("room.podium.celebration")') && !src("src/components/duel/PodiumCelebrations.tsx").includes("moment.podium.celebration"), "the podium celebration strip plays N078's slot only (Joe, 6 Dec 2026), N044 stays unwired");
check(src("src/components/duel/ScoresAreIn.tsx").includes('playCueSlot("moment.room.scoresAreIn")') && src("src/components/duel/RoundIntro.tsx").includes("goStrike") && !src("src/lib/fx/celebrations.ts").includes("moment.go.strike"), "Scores are in (N023) and GO (N061) stay as the stack has them (Joe, 6 Dec 2026)");
// One sound a moment: the podium's and the final's old per-number sounds are not also played when the slot's own file is there.
check(/const ticking = countSound === true \|\| \(typeof countSound === "string" && !own\)/.test(src("src/components/duel/AnimatedScore.tsx")), "N076 / N081: the ticks and ding play only when the slot's file isn't there");
check(/silent: silent \|\| own/.test(src("src/components/fx/GameFx.tsx")), "N116 / N043: the kit's ticks and pop go quiet when the slot plays");
check((src("src/components/duel/GameMenu.tsx").match(/menuSound$/gm) ?? []).length === 2, "N141: exactly the game menu's Sound effects and Music switches take the menu sound");
````

## scripts/feel-surge-check.tsx · 546142874

Preserve the seconds parser and the edge pulse schedule.

[L81–84](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/feel-surge-check.tsx#L81-L84)

````tsx
/* 1. the rules */
check(S.labelSeconds("9 seconds remaining") === 9 && S.labelSeconds("1 second remaining") === 1 && S.labelSeconds("") === null, "the timer's spoken label read");
check([11, 10, 6, 5, 4, 3, 1, 0].map((n) => { const b = S.surgeBeat(n); return `${b.pulse ? "p" : "-"}${b.beats}`; }).join() === "-0,p0,p0,p1,p1,p2,p2,-0", "beats from 10 s to 1 s; the heartbeat from 5 s, twice a second from 3 s");
check(S.SURGE_PULSE_PEAK === 0.18, "the edge peaks 18 % into its second, as lane A's timer pulse does");
````

Keep the timer label readable by the edge effect and its changes aligned with whole seconds.

[L90–152](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/feel-surge-check.tsx#L90-L152)

````tsx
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
  // Changed with Joe's approval, 2 Dec 2026 (Joe's emphatic edges: the beats build a step a second, faint to strongest).
  { const B = (await import("../src/lib/feel/timings")).FEEL_TIMINGS.edges.surgeBeat.opacity; const pk = r.pulses.map((p) => p.frames[1]?.opacity as number); check(pk[0] === B[0] && pk.at(-1) === B[1] && B[1] <= 1 && pk.every((v, i) => i === 0 || v > pk[i - 1]!), `building a step stronger every second (peak opacity ${pk.map((v) => v.toFixed(2)).join(" → ")})`); }
  check(r.markup === "", "after 0 (and the edge's idle time): nothing left in the markup");
````

Retain heartbeat timing, protected screen edges, motion reduction and demo suppression.

[L154–200](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/feel-surge-check.tsx#L154-L200)

````tsx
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
````

## scripts/battery-check.ts · 546142874

Keep a resting puzzle inexpensive between moves. Avoid a new per-frame countdown loop.

[L155–155](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/battery-check.ts#L155-L155)

````tsx
  { name: "puzzle between moves (Box Six)", mode: "practice", go: playPuzzle, settleMs: 2500, timer: true },
````

[L208–230](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/battery-check.ts#L208-L230)

````tsx
    Object.defineProperty(document, "hidden", { configurable: true, get: () => h });
    document.dispatchEvent(new Event("visibilitychange"));
    if (h) window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
    else window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  }, hidden);
}

try {
  /* Idle screens. */
  for (const screen of SCREENS) {
    const { context, page } = await open(screen);
    try {
      if (screen.go) await screen.go(page);
      await page.waitForTimeout(screen.settleMs);
      const f = await measureIdle(page, SAMPLE_MS);
      const problems: string[] = [];
      if (f.rafFps > IDLE_RAF_FPS) problems.push(`${f.rafFps.toFixed(1)} requestAnimationFrame frames a second (at most ${IDLE_RAF_FPS})`);
      if (f.drawnFps > IDLE_DRAWN_FPS) problems.push(`${f.drawnFps.toFixed(1)} drawn frames a second (at most ${IDLE_DRAWN_FPS})`);
      if (f.running.length) problems.push(`${f.running.length} running animation(s): ${f.running.slice(0, 4).join("; ")}`);
      lines.push(`${screen.name}: ${fmt(f)}`);
      if (problems.length) failures.push(`${screen.name} idle: ${problems.join("; ")}`);
      console.log(`${problems.length ? "FAIL" : "PASS"} idle ${screen.name}: ${fmt(f)}${problems.length ? ` — ${problems.join("; ")}` : ""}`);
      if (REPORT && f.running.length) console.log(`  running: ${f.running.join("; ")}`);
````

## scripts/fx-check.tsx · 546142874

Prevent transitions on layout properties in the timer, panel and showcase.

[L115–135](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/fx-check.tsx#L115-L135)

````tsx
// No layout animation anywhere the kit or the frame step drew.
const css = read("src/polish-layout/game-fx.css");
for (const m of css.matchAll(/transition(?:-property)?\s*:\s*([^;]+);/g)) check(!LAYOUT.test(m[1]!.replace(/var\([^)]*\)/g, "")), `game-fx.css: a transition on a layout property (${m[1]})`);
check(!/@keyframes/.test(css) || [...css.matchAll(/@keyframes[^{]+\{([\s\S]*?)\n\}/g)].every((m) => !LAYOUT.test(m[1]!)), "game-fx.css: keyframes move only transform and opacity");
for (const file of [
  "src/components/fx/GameFx.tsx",
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the game frame restyle): the arena's panel is
  // ArenaGamePanel (the mirrored ArenaSidePanel is gone); the timer's new looks and the header styles' showcase join.
  "src/components/duel/ArenaGamePanel.tsx",
  "src/components/duel/TimerBar.tsx",
  "src/design/HeaderStylesShowcase.tsx",
  "src/components/duel/RoundResult.tsx",
  "src/components/duel/RoundResultsTable.tsx",
  "src/components/duel/FinalResult.tsx",
  "src/components/async/AsyncResults.tsx",
  "src/components/offline/OfflineRunResult.tsx",
  "src/design/GameFxShowcase.tsx",
]) {
  const src = read(file);
  check(!/transition-\[(width|height|top|left|margin|padding)/.test(src) && !/transition(Property)?:\s*["'`]?(width|height|top|left)/.test(src), `${file}: animates no layout property`);
}
````

## scripts/duel-start-check.ts · 546142874

Keep the live timer out of pre-round screens.

[L114–114](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/duel-start-check.ts#L114-L114)

````tsx
assert.doesNotMatch(screen, /<PhoneShell|<RoomChat|<TimerBar|<button|fx\./);
````

[L192–192](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/duel-start-check.ts#L192-L192)

````tsx
assert.doesNotMatch(title, /<PhoneShell|<RoomChat|<TimerBar|<button|puzzleName/);
````
