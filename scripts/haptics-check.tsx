/**
 * haptics-check (31 Oct 2026, presentation only): haptics on the main moments only
 * (src/lib/haptics.ts), with navigator.vibrate mocked in happy-dom.
 *
 *  1. The helper: nine named patterns; the web Vibration API adapter plays them; a native adapter
 *     (Capacitor later) takes the same names with no call site changed.
 *  2. Each listed moment fires its pattern through the real code: the countdown (RoundIntro: tick on
 *     3, 2, 1 and go on GO), a puzzle's correct and wrong answers (usePuzzleHaptics on the shared
 *     signals) and its completion (useSignatureVerdict), the arcade moments (the sound observers: a
 *     goal, a home run, a pot, a foul, a life lost, a crash; arcadeFeedback: the buzzer) and the
 *     podium (Podium and the two-player FinalResult, for the winner only).
 *  3. Nothing fires on button taps (every button of Settings, the podium and the intro), on
 *     routine signals (a placement, a move), in an intro demo, a replay, an answer reveal or with no
 *     live board on screen; no vibrate call exists outside the helper, and haptic() is called only
 *     from the listed call sites (CALL_SITES).
 *  4. The setting: "Haptics" in Settings, on by default, saved on the device; off stops everything;
 *     on an unsupported device the Haptics row isn't drawn (and leaves no gap) and nothing calls.
 *
 *   bun scripts/haptics-check.tsx
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { Window } from "happy-dom";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}

/* ------------------------------------------------------------ happy-dom with a mocked vibrate */

const win = new Window({ url: "https://brain-blitz-duel.lovable.app/" });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "CustomEvent", "localStorage", "sessionStorage", "location", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame"] as const) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !["HTMLElement", "Element", "Node", "Event", "CustomEvent"].includes(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
// The DOM classes components test against (HTMLFormElement, SVGElement, ResizeObserver…).
for (const key of Object.getOwnPropertyNames(win)) {
  if (!/^(HTML|SVG|Mutation|Resize|Intersection|Keyboard|Pointer|Mouse|Focus|Touch|DOM|Text|Comment|Document|Shadow|Custom|Animation|Node|Range|Selection|Tree|Event)/.test(key) || key in globalThis) continue;
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: (win as unknown as Record<string, unknown>)[key] });
}
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// Timer-driven count-ups and the router's absence are not what this check is about.
const consoleError = console.error;
console.error = (...args: unknown[]) => {
  const text = String(args[0] ?? "");
  if (/not wrapped in act|useRouter must be used/.test(text)) return;
  consoleError(...args);
};
const consoleWarn = console.warn;
console.warn = (...args: unknown[]) => {
  if (/useRouter must be used/.test(String(args[0] ?? ""))) return;
  consoleWarn(...args);
};
let calls: (number | number[])[] = [];
const vibrate = (p: number | number[]) => {
  calls.push(p);
  return true;
};
const supportVibrate = (on: boolean) => {
  if (on) Object.defineProperty(win.navigator, "vibrate", { configurable: true, writable: true, value: vibrate });
  else delete (win.navigator as unknown as { vibrate?: unknown }).vibrate;
};
supportVibrate(true);

const H = await import("../src/lib/haptics");
const sound = await import("../src/lib/sound");
const fxMod = await import("../src/lib/fx");
const React = await import("react");
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The next calls only: clears the record, the setting cache and the gaps. */
const fresh = () => {
  calls = [];
  H.resetHapticsForTest();
};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const sorted = (o: Record<string, number>) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
const pat = (name: keyof typeof H.HAPTIC_PATTERNS) => {
  const p = H.HAPTIC_PATTERNS[name];
  return typeof p === "number" ? p : [...p];
};

/** A live board on screen (GameLayout's `[data-game-stage]`), as in a round. */
const stage = document.createElement("div");
stage.setAttribute("data-game-stage", "");
const showBoard = (on: boolean) => {
  if (on) document.body.appendChild(stage);
  else stage.remove();
};

/* ------------------------------------------------------------ 1. the helper */

// Changed with Joe's approval, 29 Nov 2026 (lane C, the game-feel kit): heartbeat and charge join the six; then
// powerDown (Overcharge's end, set 2).
check(same(Object.keys(H.HAPTIC_PATTERNS).sort(), ["celebrate", "charge", "error", "go", "heartbeat", "impact", "powerDown", "success", "tick"]), "the nine named patterns");
for (const name of Object.keys(H.HAPTIC_PATTERNS) as (keyof typeof H.HAPTIC_PATTERNS)[]) {
  fresh();
  check(H.haptic(name) && same(calls, [pat(name)]), `${name} plays its pattern through navigator.vibrate (${JSON.stringify(calls)})`);
}
{
  const error = H.HAPTIC_PATTERNS.error;
  check(Array.isArray(error) && error.length === 3, "error is a soft double");
  const tick = H.HAPTIC_PATTERNS.tick as number;
  const go = H.HAPTIC_PATTERNS.go as number;
  check(typeof tick === "number" && typeof go === "number" && go > tick, "go is firmer than tick");
  // The game-feel kit (lane C): the heartbeat a soft double (lub-dub), the charge a ramp of pulses that grow.
  const beat = H.HAPTIC_PATTERNS.heartbeat;
  check(Array.isArray(beat) && beat.length === 3 && beat[2]! > beat[0]!, "heartbeat is a soft double, the second beat fuller");
  const charge = H.HAPTIC_PATTERNS.charge;
  const pulses = Array.isArray(charge) ? charge.filter((_, i) => i % 2 === 0) : [];
  check(pulses.length >= 3 && pulses.every((p, i) => i === 0 || p > pulses[i - 1]!), "charge is a ramp: three or more pulses, each longer");
  // Overcharge's end (set 2): the charge run backwards, softer: three or more pulses, each shorter, the first under charge's longest.
  const down = H.HAPTIC_PATTERNS.powerDown;
  const fades = Array.isArray(down) ? down.filter((_, i) => i % 2 === 0) : [];
  check(fades.length >= 3 && fades.every((p, i) => i === 0 || p < fades[i - 1]!) && fades[0]! <= Math.max(...pulses), "powerDown is a soft fall: three or more pulses, each shorter");
}
// A native adapter takes the same names; the web API is not touched while it is in.
{
  fresh();
  const native: string[] = [];
  H.setHapticsAdapter({ supported: () => true, play: (p) => native.push(p) });
  H.haptic("impact");
  check(same(native, ["impact"]) && calls.length === 0, "a native adapter plays the named pattern instead of the web API");
  H.setHapticsAdapter(null);
  H.resetHapticsForTest();
  H.haptic("tick");
  check(same(calls, [pat("tick")]), "null restores the web adapter");
}
// Two moments in the same instant play once (a life lost that ends the run).
fresh();
H.haptic("impact");
H.haptic("impact");
check(calls.length === 1, "two moments within the gap play once");

/* ------------------------------------------------------------ 4. the setting (first: everything after runs on) */

fresh();
check(H.hapticsOn() && localStorage.getItem(H.HAPTICS_KEY) === null, "on by default");
H.setHapticsOn(false);
check(localStorage.getItem(H.HAPTICS_KEY) === "0", "off is saved on the device");
H.resetHapticsForTest(); // a fresh visit reads the saved choice
check(!H.hapticsOn(), "off is read back on the next visit");
for (const name of Object.keys(H.HAPTIC_PATTERNS) as (keyof typeof H.HAPTIC_PATTERNS)[]) H.haptic(name);
showBoard(true);
H.haptic("success", { inGame: true });
showBoard(false);
check(calls.length === 0, `the setting off stops everything (${calls.length} calls)`);
H.setHapticsOn(true);
check(localStorage.getItem(H.HAPTICS_KEY) === null && H.hapticsOn(), "on again");

// Unsupported (iPhone Safari: no navigator.vibrate): no calls, no throw, the switch shows the note.
{
  fresh();
  supportVibrate(false);
  let threw = false;
  let played = true;
  try {
    played = H.haptic("celebrate");
  } catch {
    threw = true;
  }
  check(!H.hapticsSupported() && !played && !threw, "an unsupported device makes no call and never throws");
  // An adapter that says unsupported is never asked to play.
  let asked = 0;
  H.setHapticsAdapter({ supported: () => false, play: () => asked++ });
  H.haptic("go");
  check(asked === 0, "an unsupported adapter is never asked to play");
  H.setHapticsAdapter(null);
  supportVibrate(true);
}

/* ------------------------------------------------------------ a React host */

const host = document.createElement("div");
document.body.appendChild(host);
let root = createRoot(host as unknown as HTMLElement);
const draw = async (el: React.ReactElement) => {
  await act(async () => {
    root.render(el);
  });
};
const clear = async () => {
  await act(async () => root.unmount());
  root = createRoot(host as unknown as HTMLElement);
};
const clickAll = async (selector: string, skip: (b: Element) => boolean = () => false) => {
  let n = 0;
  for (const b of Array.from(document.querySelectorAll(selector))) {
    if (skip(b)) continue;
    await act(async () => {
      (b as unknown as HTMLElement).click();
    });
    n++;
    await sleep(H.HAPTIC_GAP_MS + 10);
  }
  return n;
};

/* ------------------------------------------------------------ 4b. the Settings switch */

// Changed with Joe's approval, 14 Nov 2026 (routine consequence of the settings sheet becoming /settings): the Settings
// page's body (SettingsBody) in place of the sheet; the same switch, taps and note.
const { SettingsBody } = await import("../src/components/settings/SettingsPage");
const settingsPage = () => <div data-settings-page><SettingsBody onHowItWorks={() => undefined} onTerms={() => undefined} onSignIn={() => undefined} /></div>;
fresh();
await draw(settingsPage());
const hapticsRow = () => document.querySelector("[data-setting='haptics']");
check(hapticsRow()?.getAttribute("role") === "switch" && hapticsRow()?.getAttribute("aria-checked") === "true", "Settings has a Haptics switch, on");
check(!hapticsRow()?.querySelector("[data-setting-note]"), "no note where haptics are supported");
// 3: every button tap in Settings (but the Haptics switch) vibrates nothing.
const settingTaps = await clickAll("[data-settings-page] button", (b) => b === hapticsRow());
check(settingTaps >= 4 && calls.length === 0, `Settings' ${settingTaps} button taps made ${calls.length} haptic calls`);
await act(async () => (hapticsRow() as unknown as HTMLElement).click());
check(hapticsRow()?.getAttribute("aria-checked") === "false" && !H.hapticsOn() && localStorage.getItem(H.HAPTICS_KEY) === "0", "the switch turns haptics off and saves it");
await act(async () => (hapticsRow() as unknown as HTMLElement).click());
check(H.hapticsOn() && calls.length === 0, "the switch turns haptics back on (and taps it silently)");
await clear();
supportVibrate(false);
H.resetHapticsForTest();
await draw(settingsPage());
// Changed with Joe's approval, 15 Nov 2026 (Haptics shown only where supported): on an unsupported device the Haptics
// row isn't drawn and leaves no gap (the panel's rows run straight from Direction controls to Battery saver).
{
  const rows = Array.from(document.querySelector("[data-settings-group='controls'] [data-jz='panel'], [data-settings-group='controls'] .jz-panel")?.children ?? []);
  const marks = rows.map((r) => r.getAttribute("data-setting"));
  check(!hapticsRow() && !document.body.textContent?.includes("Not supported on this device"), "unsupported: no Haptics row and no note");
  check(marks.join(",") === "direction,battery", `unsupported: no gap where Haptics was (${marks.join(",")})`);
}
await clear();
supportVibrate(true);
document.querySelectorAll("[data-settings-page]").forEach((n) => n.remove());

/* ------------------------------------------------------------ 2a. the countdown */

const { RoundIntro } = await import("../src/components/duel/RoundIntro");
const { QueryClient, QueryClientProvider } = await import("@tanstack/react-query");
const queries = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const { INTRO_MS } = await import("../src/lib/duel/types");
{
  fresh();
  const startedAt = Date.now();
  const intro = (now: number) => (
    <QueryClientProvider client={queries}>
      <div data-particle-shape="disc">
        <RoundIntro round={1} type="sudoku" startedAt={startedAt} now={now} outcomes={[]} practice onReady={() => undefined} />
      </div>
    </QueryClientProvider>
  );
  // The play screen that takes over from it (GO comes on its first frame: components/moments/startGate.ts, 24 Dec 2026).
  const playing = (
    <QueryClientProvider client={queries}>
      <section data-particle-shape="disc">
        <div data-game-stage />
      </section>
    </QueryClientProvider>
  );
  // Before the countdown: Ready and Back taps are buttons, never haptics.
  await draw(intro(startedAt + 1000));
  const introTaps = await clickAll("button");
  check(introTaps >= 1 && calls.length === 0, `the intro's ${introTaps} button taps made ${calls.length} haptic calls`);
  fresh();
  // 3, 2, 1 (a second apart, as the shared clock ticks), then GO with the round.
  const at3 = startedAt + INTRO_MS - 2400;
  await draw(intro(at3));
  await sleep(250);
  await draw(intro(at3 + 1000));
  await sleep(250);
  await draw(intro(at3 + 2000));
  check(same(calls, [pat("tick"), pat("tick"), pat("tick")]), `tick on 3, 2, 1 (${JSON.stringify(calls)})`);
  // The count is over 2.4 s after "3", but GO waits for the round: nothing on the intro's own clock.
  await sleep(2600);
  check(same(calls, [pat("tick"), pat("tick"), pat("tick")]), `no go before the round is on screen (${JSON.stringify(calls)})`);
  await draw(playing);
  await sleep(200);
  check(same(calls, [pat("tick"), pat("tick"), pat("tick"), pat("go")]), `go on GO (${JSON.stringify(calls)})`);
  await clear();
  // Setting off: a whole countdown is silent.
  fresh();
  H.setHapticsOn(false);
  await draw(intro(Date.now() - INTRO_MS + 2400));
  await sleep(250);
  await clear();
  check(calls.length === 0, "the countdown with the setting off");
  H.setHapticsOn(true);
}

/* ------------------------------------------------------------ 2b. puzzles: correct, wrong, completion */

const { usePuzzleHaptics } = await import("../src/components/puzzles/usePuzzleHaptics");
function PuzzleScreen({ board }: { board: boolean }) {
  const ref = React.useRef<HTMLDivElement>(null);
  usePuzzleHaptics(ref, true);
  return <div ref={ref}>{board ? <div data-game-stage /> : <div data-answer-reveal />}</div>;
}
const gap = () => sleep(H.SUCCESS_GAP_MS + 20);
{
  await draw(<PuzzleScreen board />);
  fresh();
  fxMod.fx.onCorrect();
  check(same(calls, [pat("success")]), `a correct answer (fx.onCorrect) gives success (${JSON.stringify(calls)})`);
  fresh();
  fxMod.fx.onWrong();
  check(same(calls, [pat("error")]), `a wrong answer (fx.onWrong) gives error (${JSON.stringify(calls)})`);
  fresh();
  sound.playCue("wrong");
  check(same(calls, [pat("error")]), `the "wrong" cue gives error (${JSON.stringify(calls)})`);
  fresh();
  sound.playCue("correct");
  check(same(calls, [pat("success")]), `the "correct" cue gives success (${JSON.stringify(calls)})`);
  fresh();
  fxMod.fx.onStageComplete();
  check(same(calls, [pat("success")]), `a solved stage gives success (${JSON.stringify(calls)})`);
  // Routine signals: placements, moves, ticks, a refused move.
  fresh();
  fxMod.fx.onPlace();
  await sleep(80);
  fxMod.fx.onMove();
  await sleep(80);
  sound.playCue("tick");
  await sleep(80);
  sound.playCue("lock");
  const { puzzleReject } = await import("../src/lib/fx/puzzleReject");
  puzzleReject(document.querySelector("[data-game-stage]"));
  check(calls.length === 0, `routine puzzle signals made ${calls.length} haptic calls`);
  // An intro demo (hushed) and a replay on screen: nothing.
  fresh();
  sound.hushForDemo(true);
  fxMod.fx.onCorrect();
  fxMod.fx.onWrong();
  sound.hushForDemo(false);
  sound.quietForReplay(true);
  fxMod.fx.onCorrect();
  await sleep(80);
  sound.playCue("wrong");
  sound.quietForReplay(false);
  check(calls.length === 0, `an intro demo or a replay made ${calls.length} haptic calls`);
  // An answer reveal holds them (AnswerReveal's verdict cues: fx.onCorrect / fx.onWrong).
  fresh();
  const release = H.holdHaptics();
  fxMod.fx.onCorrect();
  await sleep(80);
  fxMod.fx.onWrong();
  release();
  check(calls.length === 0, `under an answer reveal ${calls.length} haptic calls`);
  // No live board (the reveal screen's own verdict): nothing.
  await draw(<PuzzleScreen board={false} />);
  fresh();
  fxMod.fx.onCorrect();
  await sleep(80);
  fxMod.fx.onWrong();
  check(calls.length === 0, `with no live board ${calls.length} haptic calls`);
  await clear();
}
// Completion: the verdict, timed from this phone's own submit, while the board is still up.
{
  const { useSignatureVerdict } = await import("../src/lib/fx/useSignature");
  const { noteSignatureSubmit } = await import("../src/lib/fx/signature");
  type Verdict = Parameters<typeof useSignatureVerdict>[1];
  function Verdicted({ k, verdict }: { k: string; verdict: Verdict }) {
    useSignatureVerdict(k, verdict);
    return <div data-game-stage />;
  }
  const solved = { type: "sudoku", arcade: false, correct: true, score: 160, msRemaining: 40_000, timeLimitMs: 90_000 } as Verdict;
  fresh();
  noteSignatureSubmit("sudoku");
  await draw(<Verdicted k="r1" verdict={solved} />);
  check(same(calls, [pat("success")]), `a completed puzzle gives success (${JSON.stringify(calls)})`);
  await clear();
  await gap();
  fresh();
  noteSignatureSubmit("sudoku");
  await draw(<Verdicted k="r2" verdict={{ ...solved!, correct: false, score: 40 }} />);
  check(calls.length === 0, "an unfinished puzzle's verdict gives nothing");
  await clear();
  fresh();
  await draw(<Verdicted k="r3" verdict={{ ...solved!, type: "nonogram" }} />);
  check(calls.length === 0, "a verdict with no submit on this phone (a reload) gives nothing");
  await clear();
  fresh();
  noteSignatureSubmit("hover");
  await draw(<Verdicted k="r4" verdict={{ ...solved!, type: "hover", arcade: true }} />);
  check(calls.length === 0, "an arcade verdict gives nothing (its own moments and the buzzer do)");
  await clear();
}

/* ------------------------------------------------------------ 2c. arcade moments */

const GS = await import("../src/lib/fx/gameSounds");
const { arcadeFeedback } = await import("../src/lib/fx/arcade");
const FK = await import("../src/lib/arcade/freekick");
const HR = await import("../src/lib/arcade/homerun");
const POOL = await import("../src/lib/arcade/pool");

/** Plays two frames of an observer (prev, next) on a live board; returns the calls. */
const observe = async <S,>(make: () => { frame: (s: S, running: boolean) => void; stop: () => void }, prev: S, next: S, board = true) => {
  fresh();
  showBoard(board);
  const o = make();
  o.frame(prev, true);
  o.frame(next, true);
  o.stop();
  showBoard(false);
  const out = calls;
  await sleep(H.HAPTIC_GAP_MS + 10);
  return out;
};
const any = <T,>(v: unknown) => v as T;

// Top Bins: a goal.
{
  const shot = (out: number) => ({ out, z: 0, post: false, bar: false });
  const prev = any<Parameters<ReturnType<typeof GS.freekickSounds>["frame"]>[0]>({ tick: 100, phase: FK.FK_FLIGHT, kickTick: 90, fl: shot(0), targets: 0 });
  const goal = { ...prev, tick: 101, fl: shot(FK.FK_OUT_GOAL) };
  check(same(await observe(GS.freekickSounds, prev, goal), [pat("success")]), "a goal (Top Bins) gives success");
  check((await observe(GS.freekickSounds, prev, { ...prev, tick: 101, fl: shot(FK.FK_OUT_SAVED) })).length === 0, "a save gives nothing");
  check((await observe(GS.freekickSounds, prev, { ...prev, tick: 101, fl: shot(FK.FK_OUT_WALL) })).length === 0, "a wall hit gives nothing");
  check((await observe(GS.freekickSounds, prev, goal, false)).length === 0, "a goal with no live board (a demo or replay) gives nothing");
}
// Home Run: a home run.
{
  const base = HR.homerunInit(1);
  const hit = (out: number) => ({ out, q: 950, sign: -1, feet: 300, spray: 0 });
  const prev = { ...base, tick: 200 };
  const homer = { ...base, tick: 201, hits: [...base.hits, any<(typeof base.hits)[number]>(hit(HR.OUT_HOMER))] };
  check(same(await observe(GS.homerunSounds, prev, homer), [pat("success")]), "a home run gives success");
  const fair = { ...base, tick: 201, hits: [...base.hits, any<(typeof base.hits)[number]>(hit(HR.OUT_FAIR))] };
  check((await observe(GS.homerunSounds, prev, fair)).length === 0, "an ordinary hit gives nothing");
}
// Cue Ball: a pot (both revisions), a foul, the cue ball's scratch.
{
  const balls = (downAt?: number) => [{ x: 0, y: 0, vx: 0, vy: 0 }, { x: 0, y: 0, vx: 0, vy: 0, ...(downAt === undefined ? {} : { downAt }) }];
  const v1 = any<Parameters<ReturnType<typeof GS.poolSounds>["frame"]>[0]>({ rev: 1, tick: 300, phase: POOL.POOL_ROLL, balls: balls(), hits: 0, cushionTick: 0, pots: 0, scratches: 0, fouls: 0, black: 0 });
  check(same(await observe(GS.poolSounds, v1, { ...v1, tick: 301, pots: 1 }), [pat("success")]), "a pot gives success (poolRev 1)");
  check(same(await observe(GS.poolSounds, v1, { ...v1, tick: 301, fouls: 1 }), [pat("error")]), "a foul gives error");
  check((await observe(GS.poolSounds, v1, { ...v1, tick: 301, hits: 1, cushionTick: 301 })).length === 0, "ball-on-ball and cushions give nothing");
  const { POOL_DROP_MOUTH_TICKS } = await import("../src/lib/arcade/pool.renderer");
  const v2 = { ...v1, rev: 2, balls: balls(300 - POOL_DROP_MOUTH_TICKS + 1) };
  check(same(await observe(GS.poolSounds, v2, { ...v2, tick: 301 }), [pat("success")]), "a pot gives success (poolRev 2, as it reaches the mouth)");
  const scratch = { ...v1, rev: 2, balls: [{ ...balls()[0]!, downAt: 300 - POOL_DROP_MOUTH_TICKS + 1 }, balls()[1]!] };
  check((await observe(GS.poolSounds, scratch, { ...scratch, tick: 301 })).length === 0, "the cue ball's own drop is no pot");
}
// A life lost and a crash.
{
  const cross = any<Parameters<ReturnType<typeof GS.crossSounds>["frame"]>[0]>({ tick: 50, lives: 3, dead: false, score: 0, row: 0, hops: 0, best: 0, crossings: 0 });
  check(same(await observe(GS.crossSounds, cross, { ...cross, tick: 51, lives: 2 }), [pat("impact")]), "a life lost (Jaywalk) gives impact");
  const flip = any<Parameters<ReturnType<typeof GS.flipSounds>["frame"]>[0]>({ tick: 50, ended: 0 });
  check(same(await observe(GS.flipSounds, flip, { ...flip, tick: 51, ended: 2 }), [pat("impact")]), "a crash (Roofbound) gives impact");
}
// The arcade round's buzzer (arcadeFeedback at the run's end), once.
{
  fresh();
  showBoard(true);
  const feed = arcadeFeedback({ game: "hover" });
  feed({ tick: 10 }, false);
  check(calls.length === 0, "a running arcade frame gives nothing");
  feed({ tick: 11 }, true);
  feed({ tick: 12 }, true);
  check(same(calls, [pat("impact")]), `the buzzer gives impact once (${JSON.stringify(calls)})`);
  showBoard(false);
  await sleep(H.HAPTIC_GAP_MS + 10);
  fresh();
  arcadeFeedback({ game: "hover" })({ tick: 11 }, true);
  check(calls.length === 0, "the buzzer with no live board (a reveal's replay) gives nothing");
  fresh();
  showBoard(true);
  sound.hushForDemo(true);
  arcadeFeedback({ game: "hover" })({ tick: 11 }, true);
  sound.hushForDemo(false);
  showBoard(false);
  check(calls.length === 0, "the buzzer in an intro demo gives nothing");
}

/* ------------------------------------------------------------ 2d. the podium */

const { Podium } = await import("../src/components/duel/Podium");
const { FinalResult } = await import("../src/components/duel/FinalResult");
const standings = [1, 2, 3].map((slot) => ({
  slot,
  name: ["Ana", "Bo", "Cy"][slot - 1]!,
  status: "active",
  total: 300 - slot * 20,
  roundScore: 150 - slot * 20,
  roundCorrect: true,
  answerMs: 20_000,
  position: slot,
  previousPosition: null,
  summary: "",
  detail: [],
}));
const podium = (mySlot: number) => (
  <Podium rows={standings as never} mySlot={mySlot} results={[]} roundOrder={["hover"]} isHost busy={false} onPlayAgain={() => undefined} onLeave={() => undefined} />
);
{
  fresh();
  await draw(podium(1));
  // Changed with Joe's approval, 4 Dec 2026 (stage 8 PR 3: the winner's celebrate moved to the winner reveal).
  check(calls.length === 0, `the podium makes no haptic: the winner's celebrate is the reveal's (${JSON.stringify(calls)})`);
  await clear();
  fresh();
  await draw(podium(2));
  check(calls.length === 0, "no podium haptic for anyone else");
  const podiumTaps = await clickAll("button");
  check(podiumTaps >= 1 && calls.length === 0, `the podium's ${podiumTaps} button taps made ${calls.length} haptic calls`);
  await clear();
  const final = (outcome: "win" | "loss" | "draw") => (
    <FinalResult outcome={outcome} myName="Ana" opponentName="Bo" myTotal={500} opponentTotal={400} breakdown={[{ round: 1, mine: 100, theirs: 80 }]} roundOrder={["hover"]} busy={false} onPlayAgain={() => undefined} isHost onHome={() => undefined} />
  );
  fresh();
  await draw(final("win"));
  // Changed with Joe's approval, 4 Dec 2026 (stage 8 PR 3: the winner's celebrate moved to the winner reveal).
  check(calls.length === 0, "the two-player final makes no haptic: the winner's celebrate is the reveal's");
  await clear();
  for (const outcome of ["loss", "draw"] as const) {
    fresh();
    await draw(final(outcome));
    check(calls.length === 0, `no final haptic on a ${outcome}`);
    await clear();
  }
}

/* ------------------------------------------------------------ 3. the call sites, from the source */

const SRC = join(import.meta.dir, "..", "src");
const files: string[] = [];
const walk = (dir: string) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(name)) files.push(p);
  }
};
walk(SRC);
/** Every haptic() call outside the helper, by file and pattern (the PR lists them). */
const CALL_SITES: Record<string, Record<string, number>> = {
  "components/duel/RoundIntro.tsx": { tick: 1, go: 1 },
  "components/puzzles/usePuzzleHaptics.ts": { "pattern": 1 },
  "lib/fx/useSignature.ts": { success: 1 },
  "lib/fx/arcade.ts": { impact: 1 },
  "lib/fx/gameSounds.ts": { pattern: 1 },
  "puzzles/chainTap.tsx": { error: 1 },
  "puzzles/dual.tsx": { impact: 1 },
  "puzzles/swerve.tsx": { impact: 1 },
  "puzzles/ricochet.tsx": { impact: 1 },
  // Changed with Joe's approval, 4 Dec 2026 (stage 8 PR 3: the winner reveal and podium are one scene in WinnerReveal.tsx.
  // Every other phone: a tick per podium landing (3rd, the winner's name, 2nd's name). The winner's phone: celebrate
  // alone as their name drops, ticks for 3rd and 2nd. The bottom rows, a skip and a reopened finished room: none.)
  "components/duel/WinnerReveal.tsx": { tick: 1, celebrate: 1 },
  "components/duel/RoomChat.tsx": { tick: 1 },
  "components/duel/Standings.tsx": { success: 1 },
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the games effects kit, phase 2 step 4): the
  // kit's one call site (lib/fx/kit.ts gameFx: wrong, near miss and the payoff moments, through the same gates).
  "lib/fx/kit.ts": { plan: 1 },
  // Changed with Joe's approval, 28 Nov 2026 (S1, PR 1 item 5: a light haptic on every press in app chrome): the press
  // listener's one call (lib/pressFeel.ts, the light tick on a completed tap outside game art).
  "lib/pressFeel.ts": { tick: 1 },
  // Changed with Joe's approval, 29 Nov 2026 (lane C, the game-feel kit): the feel kit's one call site, the heartbeat
  // (tense moments, the last seconds), the charge ramp and Overcharge's power-down, through the same in-game gates.
  "lib/feel/feelHaptics.ts": { heartbeat: 1, charge: 1, powerDown: 1 },
  // Changed with Joe's approval, 1 Dec 2026 (stage 4 PR 4.3, the reveal tiers): the top tier's touch on a reveal
  // (lib/results/tierGlow.ts tierHaptic: success at Overload, celebrate at Lightning; reveals only).
  "lib/results/tierGlow.ts": { success: 1, celebrate: 1 },
};
/**
 * gameSounds' feel() calls: the arcade moments (success: goal, home run, pot x2, Blockfall's three or four rows at
 * once and Alley Roll's 100 pocket (1 Nov 2026), Ringer's gold cup (3 Nov 2026, the brief's main moments: pocket,
 * gold cup, buzzer); error: foul; impact: lives and crashes, Ricochet's hit and Bastion's base hit since 1 Nov 2026,
 * Blockzone's top-out since 15 Nov 2026).
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of Blockzone's top-out haptic): impact 19 → 20.
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): Rally's life lost (rallyRev 13),
 * impact 20 → 21.
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Cards and Board overhaul): tick 0 → 1, the
 * light pick up / place / match touch in the five card and tile games (cardFeel).
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): success 7 → 12 (a marble in
 * Tilt's cup, a Gemstone cascade, Coral Pop's reef cleared, Rainbow Bridge's coin in the pot, a Ball Tracker marble home).
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Crazy Golf overhaul: haptics on putts, chips,
 * holes and water, the brief's list): tick 0 → 1 (the strike), success 7 → 8 (holed), impact 20 → 21 (water).
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Home Run and Top Bins overhaul: haptics on the
 * key moments): homerunRev 5's home run (success 7 → 8), strikeout (impact 20 → 21) and a run scoring (tick, new).
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Sports overhaul): Apex's lights out (go), grass
 * (error), kerb rumble (tick, every 10 ticks on the kerb), clean sector (success) and finish (celebrate); Cue Ball's black
 * potted legally (celebrate) and the black too soon (error); Curl Champ's release (tick), stone on stone (impact) and a
 * stone coming to rest counting or after a takeout (success): success 7 → 9, error 1 → 3, impact 20 → 21, tick 2, go 1,
 * celebrate 2.
 * Changed with Joe's approval, 16 Nov 2026 (routine: arcade train combine): success 16, error 3, impact 24, tick 5, go 1
 * and celebrate 2 together.
 * Changed 18 Dec 2026 (comebacks build 2, listed for Joe's yes): Top Bins' freekickRev 8 goal feels success as the older
 * rounds' goal does (its own sound path, gameSounds' fk8Sound): success 16 → 17.
 */
// New-games batch (19 Dec 2026; pre-approved: follows from adding games): the sound observers' feel() moments of every game joined since the 13 Dec run, added once: success 16 → 24, error 3 → 6, impact 24 → 33, tick 5 → 8, celebrate 2 → 4.
// Touchdown (Dec 2026): a landing (success), a crash (error), the last pad (celebrate).
// Stampede (27 Dec 2026; pre-approved: follows from adding a game): falling short at a wall or losing everyone (error), a gate (impact) and a perfect
// split (success): error 9 → 10, impact 40 → 41, success 27 → 28.
// One Bolt and Hit Me (27 Dec 2026; pre-approved: follows from adding the games): success 30 → 32, error 11 → 12, impact 43 → 47.
// Past Lives and Return to Sender (27 Dec 2026; pre-approved: follows from adding games): a ghost's touch and the last shield's end; a burst well, a dome's hit
// and its fall: impact 47 → 52.
// Swallow the Sun and Flail (27 Dec 2026; pre-approved: follows from adding games): Swallow torn (error) and the sun eaten (celebrate); Flail's mine
// and boss hit (impact), big swing (success), shield lost (error) and win (celebrate): success 32 → 33, error 12 → 14, impact 47 → 49, celebrate 6 → 8.
// Swerve's race (swerveRev 6, 31 Dec 2026): a hit (impact 54 → 55) and the finish ring (celebrate 8 → 9).
// Vertigo's rolling race (vertigoRev 4, 31 Dec 2026; follows from the new stamp, whose sounds are its own): a kerb shot (success)
// and a fall (impact), as the older races' boost and fall: success 33 → 34, impact 54 → 55.
// Downhill's race (downhillRev 5, 31 Dec 2026; follows from the new stamp): the poles driven down in full and a landing hit hard (impact), an off-beat
// push and a gate's pole knocked flat (tick) and a fall (error): impact 54 → 56, tick 8 → 10, error 14 → 15.
// Meteor's skim (snakeRev 19, 31 Dec 2026; Joe: easy to see, hear and feel): a tick as the burst starts: tick 10 → 11.
// The Divide divideRev 3 (1 Jan 2027, follows from the new stamp): lightning crossing the board, impact 60 → 61.
// Circuit Duel circuitRev 3 (1 Jan 2027; follows from the new stamp): a loop closed (success) and its burn-out (impact): success 35 → 36, impact 60 → 61.
// Charge & Bank's beat and catch (bankRev 4, 1 Jan 2027; follows from the new stamp, whose sounds are its own): a catch or a last-moment bank
// (success) and a wipe (impact), as the older stamps' clutch and wipe: success 35 → 36, impact 60 → 61.
// Changed 1 Jan 2027 (routine consequence of inkRev 22): Rainbow Bridge's clean pluck (tick) and its coin potted (success), success 35 → 36, tick 11 → 12.
// Return to Sender's senderRev 3 (1 Jan 2027, approved with the build: follows the new stamp): a full house (celebrate), a dome's hit and its fall
// (impact): impact 60 → 62, celebrate 9 → 10. The older stamps' three are still there.
// Flail flailRev 3 (1 Jan 2027; follows from the new stamp): a full-speed throw leaving the chain: impact 60 → 61.
// Roofbound's lava sprint (flipRev 19, 1 Jan 2027): a stumble (impact 60 → 61) and a rock smashed (success 35 → 36).
// The live matches of 2 Jan 2027 (pre-approved: follows from adding the games): The Divide, Circuit Duel and Word Thief, a loss of your own (impact 67 → 70); Common Ground, Trio and Word Thief, a wrong claim (error 16 → 19).
// The attack live Blockzone and The Storm share (2 Jan 2027, pre-approved the same way): a hit landing (impact 70 → 71).
// High Rise's thrown floor (skylineRev 16, 1 Jan 2027; follows from the new stamp, whose sounds are its own): a pair settling (success), an
// overhang snapping (error), a miss and the last one (impact), a floor landing (tick) and a stone one (go): success 35 → 36,
// error 16 → 17, impact 60 → 62, tick 11 → 12, go 2 → 3.
// Grappler's forest race (swingRev 24, 2 Jan 2027; Joe: see and feel the moment to let go): a knock and a dunk (impact 67 → 69), the gold
// opening on the wheel (tick 12 → 13) and the flag (celebrate 10 → 11).
// All-Rounder (2 Jan 2027; follows from adding the game): a bar cleared (success 39 → 40), a false start, a trip and a foul (error 16 → 19), a
// landing and a throw (impact 67 → 69) and the meeting won (celebrate 10 → 11).
const FEEL = { success: 41, error: 23, impact: 77, tick: 14, go: 3, celebrate: 12 };
// Hover hoverRev 17 (31 Dec 2026, routine consequence of the new stamp): a skip (go 1 → 2), a power skip and a crash (impact 54 → 56), a roll (success 33 → 34), a scrape (error 14 → 15).
// The Storm (Joulz, 18 Dec 2026; pre-approved: follows from adding the game): its sound observer's feel() moments, impact 24 → 26.
// Charge & Bank (Joulz, 18 Dec 2026; pre-approved: follows from adding the game): its sound observer's feel() moments, success 16 → 17, impact 24 → 25.
// Circuit Duel (Joulz, 18 Dec 2026; pre-approved: follows from adding the game): its sound observer's feel() moments, impact 24 → 26.
// Live attacks (2 Jan 2027; pre-approved: follows from adding live Blockzone and The Storm for two): the knock when what a rival sent lands, impact 54 → 55.

/**
 * Puck Rush (18 Dec 2026, follows from adding the game): a goal (success 16 → 17) and a save (impact 24 → 25).
 */

/**
 * Vertigo (18 Dec 2026, follows from adding the game): a boost (success 16 → 17) and going over the edge (impact 24 → 25).
 */

/**
 * The Divide (Joulz, 19 Dec 2026; pre-approved: follows from adding the game): a cut trail and the last life lost (impact),
 * impact 24 → 26 (counted with the rest in FEEL above, in the new-games batch).
 * Fragile and Bring It Down (27 Dec 2026): success 27 → 29, error 9 → 10, impact 40 → 42.
 */

/**
 * Outpost (19 Dec 2026, follows from adding the game): a special that hits three or more (success 16 → 17) and a heart
 * lost (impact 24 → 25).
 */
const found: Record<string, Record<string, number>> = {};
for (const file of files) {
  const rel = file.slice(SRC.length + 1);
  const text = readFileSync(file, "utf8");
  if (rel !== "lib/haptics.ts") {
    check(!/navigator\s*\.\s*vibrate/.test(text), `${rel}: calls navigator.vibrate outside lib/haptics.ts`);
    check(!/\bbuzz\(|hapticTick\(/.test(text), `${rel}: an old ad-hoc haptic (buzz / hapticTick)`);
  }
  if (rel === "lib/haptics.ts") continue;
  for (const m of text.matchAll(/\bhaptic\(\s*("(\w+)"|(\w+))/g)) {
    const key = m[2] ?? m[3]!;
    (found[rel] ??= {})[key] = (found[rel]![key] ?? 0) + 1;
  }
}
check(same(Object.keys(found).sort(), Object.keys(CALL_SITES).sort()), `haptic() call sites: ${JSON.stringify(Object.keys(found).sort())}`);
for (const [rel, want] of Object.entries(CALL_SITES)) check(same(sorted(found[rel] ?? {}), sorted(want)), `${rel}: haptic() calls ${JSON.stringify(found[rel])}, expected ${JSON.stringify(want)}`);
{
  const text = readFileSync(join(SRC, "lib/fx/gameSounds.ts"), "utf8");
  const feel: Record<string, number> = {};
  for (const m of text.matchAll(/\bfeel\("(\w+)"\)/g)) feel[m[1]!] = (feel[m[1]!] ?? 0) + 1;
  check(same(sorted(feel), sorted(FEEL)), `gameSounds' feel() moments ${JSON.stringify(feel)}, expected ${JSON.stringify(FEEL)}`);
  // Every in-game call is gated (no demo, replay, reveal or missing board).
  check(/haptic\(pattern, \{ inGame: true \}\)/.test(text), "gameSounds' moments use the in-game gate");
}
for (const rel of ["lib/fx/arcade.ts", "lib/fx/useSignature.ts", "puzzles/chainTap.tsx", "puzzles/dual.tsx", "puzzles/swerve.tsx", "puzzles/ricochet.tsx", "components/puzzles/usePuzzleHaptics.ts"])
  check(/inGame: true/.test(readFileSync(join(SRC, rel), "utf8")), `${rel}: an in-game moment without the in-game gate`);
// Wiring: PhoneShell mounts the puzzle listener on puzzle screens only; AnswerReveal holds haptics.
{
  const shell = readFileSync(join(SRC, "components/duel/PhoneShell.tsx"), "utf8");
  check(/usePuzzleHaptics\(surfaceRef, Boolean\(gameScreen && definition && !definition\.arcadeRun && definition\.category !== "arcade"\)\)/.test(shell), "PhoneShell mounts usePuzzleHaptics on puzzle game screens");
  const reveal = readFileSync(join(SRC, "components/duel/AnswerReveal.tsx"), "utf8");
  check(/holdHaptics\(\)/.test(reveal), "AnswerReveal holds haptics while it is up");
}

/* ------------------------------------------------------------ report */

await clear();
if (failures.length) {
  console.log(`haptics-check: FAIL (${failures.length} of ${passes + failures.length})`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`haptics-check: PASS (${passes} checks)`);
process.exit(0);
