/**
 * closed-board-check (the whole-app audit of 26 Dec 2026, findings 6 and 8; happy-dom, no browser, a few seconds): once
 * the clock has sent a puzzle's board, what is on the screen is what was sent, until the result.
 *
 *  - In a room the board took moves until its score was back, so a turn made meanwhile showed on Turntable's board and in
 *    its finish ("1 turn") but not in its result ("0 turns"). The real stage, closed the way the room now closes it, takes
 *    no tap and no key, and sends no other draft; an arcade stage is never closed by it (its own clock ends it).
 *  - The Daily, challenges and offline Practice forgot the board's inputs as the answer landed, with the board still up for
 *    its finish: Lightbender showed all three shots again. The real stage keeps its last attempt until it has gone; the
 *    next round starts clean; leaving the page mid-round forgets nothing.
 *
 *   bun scripts/closed-board-check.tsx
 */
import { readFileSync } from "node:fs";
import { Window } from "happy-dom";

const win = new Window({ url: "https://joulz.uk/", width: 390, height: 844 });
const g = globalThis as Record<string, unknown>;
for (const key of ["window", "document", "navigator", "Node", "Element", "HTMLElement", "HTMLButtonElement", "SVGElement", "Text", "Event", "CustomEvent", "MouseEvent", "PointerEvent", "KeyboardEvent", "FocusEvent", "getComputedStyle", "MutationObserver", "matchMedia", "localStorage", "sessionStorage", "location"]) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !/^[A-Z]/.test(key);
  Object.defineProperty(g, key, { configurable: true, writable: true, value: key === "window" ? win : bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
g["IS_REACT_ACT_ENVIRONMENT"] = true;
g["ResizeObserver"] = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
g["requestAnimationFrame"] = (cb: (t: number) => void) => setTimeout(() => cb(performance.now()), 16);
g["cancelAnimationFrame"] = (id: number) => clearTimeout(id);
const loud = console.error;
console.error = (...args: unknown[]) => {
  if (typeof args[0] === "string" && /not wrapped in act|act\(\.\.\.\)/.test(args[0])) return;
  loud(...args);
};

const failures: string[] = [];
let checks = 0;
const check = (ok: boolean, message: string) => {
  checks++;
  if (!ok) {
    failures.push(message);
    console.log(`FAIL ${message}`);
  }
};

const React = await import("react");
const { act } = React;
const { createRoot } = await import("react-dom/client");
const { generatePuzzle } = await import("../src/lib/duel/generate.server");
const { withSeededRandom } = await import("../src/lib/duel/random");
const { puzzleDef } = await import("../src/lib/duel/registry");
const { SteadyOrPlain } = await import("../src/components/duel/SteadyStage");
const { clearAllStageStateForReload, useClearStageStateAfter, useStageState } = await import("../src/lib/duel/stageState");
type PuzzleType = import("../src/lib/duel/types").PuzzleType;

const deal = (type: PuzzleType, seed: number) => withSeededRandom(seed, () => generatePuzzle(type));
const host = document.createElement("div");
document.body.append(host);
const tick = (ms = 0) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
const press = (el: Element | null | undefined) => act(async () => void el?.dispatchEvent(new MouseEvent("click", { bubbles: true })));
/** What it reads, each element's own text apart. */
const text = () => [...host.querySelectorAll("*")].filter((e) => !e.children.length && e.textContent).map((e) => e.textContent!.trim()).join(" · ");

/* ------------------------------------------------------------------ 6: a room's board, closed by the clock */
{
  const puzzle = deal("rings", 61);
  const { Stage } = puzzleDef("rings");
  const drafts: string[] = [];
  const startedAt = Date.now() - 5_000;
  const root = createRoot(host);
  const show = (closed: boolean, locked = false) =>
    act(async () =>
      root.render(
        <SteadyOrPlain Stage={Stage} steady={false} closed={closed} stateKey="room-1" puzzle={puzzle} phaseStartedAt={startedAt} now={Date.now()} locked={locked} onSubmit={() => undefined} onDraftAnswer={(a) => void drafts.push(a)} />,
      ),
    );
  await show(false);
  await tick();
  const ring = () => [...host.querySelectorAll("button")].find((b) => / ring$/.test(b.getAttribute("aria-label") ?? "") && !b.disabled);
  await press(ring());
  const turner = () => host.querySelector("[data-tt-turn] button");
  check(!!turner(), "6: the test can turn a wheel while the round is open");
  await press(turner());
  await tick(400);
  const was = text();
  const sent = drafts.at(-1);
  check(/1 turn\b/.test(was) && !!sent, `6: an open board takes a turn and drafts it ("${was.slice(0, 60)}")`);
  const at = drafts.length;
  await show(true);
  // A tap already on its way lands on whatever is still there; a key, on the page.
  await press(ring());
  await press(turner());
  for (const label of ["Undo", "Reset"]) await press([...host.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === label));
  for (const key of ["1", "ArrowRight", "z", "r"]) await act(async () => void window.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true })));
  await tick(400);
  check(text().includes("1 turn") && !text().includes("2 turns"), `6: once the clock has sent it, the board stays as it was sent ("${text().slice(0, 60)}")`);
  check(drafts.slice(at).every((d) => d === sent), "6: and nothing else is drafted");
  await show(true, true);
  check(text().includes("1 turn"), "6: nor when the score comes");
  await act(async () => root.unmount());

  let lockedAs: boolean | null = null;
  const Arcade = ({ locked }: { locked: boolean }) => ((lockedAs = locked), null);
  const arcade = createRoot(host);
  await act(async () => arcade.render(<SteadyOrPlain Stage={Arcade as never} steady closed stateKey="room-2" puzzle={puzzle} phaseStartedAt={0} now={0} locked={false} onSubmit={() => undefined} />));
  check(lockedAs === false, "6: an arcade run is left to its own clock");
  await act(async () => arcade.unmount());

  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  const effect = /\/\/ Timer ran out without a submission[\s\S]*?\n  \}, \[/.exec(route)?.[0] ?? "";
  check(/noteRoundEnded\(puzzle\.type, \{ answer: drafts\.current\(stateKey\), by: "clock" \}\);\s*setBuzzed\(stateKey\);\s*sender\.send\(/.test(effect), "6: the room closes the board in the same step as it reads and sends it");
  check(/closed=\{buzzed !== "" && buzzed === stateKey\}/.test(route), "6: this round's board alone");
}

/* ------------------------------------------------------------------ 8: the Daily's board, up through its finish */
{
  clearAllStageStateForReload();
  const puzzle = deal("laser", 8);
  const { Stage } = puzzleDef("laser");
  type Step = { round: number; up: boolean; locked: boolean };
  function Run({ step }: { step: Step }) {
    const key = `async-r-${step.round}`;
    useClearStageStateAfter(step.up ? key : "");
    return step.up ? <Stage key={key} stateKey={key} puzzle={puzzle} phaseStartedAt={Date.now()} now={Date.now()} locked={step.locked} onSubmit={() => undefined} /> : <p>result</p>;
  }
  const open = async (step: Step) => {
    const root = createRoot(host);
    const to = (next: Step) => act(async () => root.render(<Run step={next} />));
    await to(step);
    return { to, close: () => act(async () => root.unmount()) };
  };
  const shots = () => /(\d+) shots?/.exec(text())?.[1];
  const run = await open({ round: 1, up: true, locked: false });
  const given = Number(shots());
  check(given > 1, `8: Lightbender opens with its shots (${given})`);
  const fire = () => host.querySelector('[data-light-dock="fire"]') as HTMLButtonElement | null;
  for (let i = 0; i < 200 && Number(shots()) > 0; i++) {
    if (!fire()?.disabled) await press(fire());
    await tick(50);
  }
  check(shots() === "0", `8: every shot fired (${shots()} left)`);
  // The buzzer: the answer lands and the finish plays over the same board.
  await run.to({ round: 1, up: true, locked: true });
  await run.to({ round: 1, up: true, locked: true });
  await tick(50);
  check(shots() === "0", `8: the last attempt stays up through the finish (${shots()} shots)`);
  await run.to({ round: 1, up: false, locked: true });
  await run.to({ round: 1, up: true, locked: false });
  check(Number(shots()) === given, "8: once the board has gone its inputs go too");
  await press(fire());
  await tick(50);
  const mid = shots();
  await run.close();
  const back = await open({ round: 1, up: true, locked: false });
  check(shots() === mid && Number(mid) === given - 1, `8: leaving the page mid-round and coming back forgets nothing (${mid} shots)`);
  await back.to({ round: 2, up: true, locked: false });
  check(Number(shots()) === given, "8: the next round starts clean");
  await back.close();
}
{
  // The hook alone: the old key goes only once another is up.
  let value = 0;
  let set: (n: number) => void = () => undefined;
  const Probe = ({ up }: { up: string }) => {
    useClearStageStateAfter(up);
    const [v, s] = useStageState(up || "none", "v", () => 0);
    value = v;
    set = s;
    return null;
  };
  const root = createRoot(host);
  await act(async () => root.render(<Probe up="a" />));
  await act(async () => set(7));
  await act(async () => root.render(<Probe up="a" />));
  check(value === 7, "8: the board's inputs stand while it is up");
  await act(async () => root.render(<Probe up="" />));
  await act(async () => root.render(<Probe up="a" />));
  check(value === 0, "8: and are gone after it");
  await act(async () => root.unmount());

  const run = readFileSync("src/components/async/AsyncRun.tsx", "utf8");
  check(!/clearStageState\(/.test(run) && /useClearStageStateAfter\(step\.kind === "puzzle" \|\| \(step\.kind === "reveal" && step\.play !== undefined\)/.test(run), "8: the Daily and challenges keep the board's inputs until its finish is over");
  const practice = readFileSync("src/routes/practice.tsx", "utf8");
  const queued = /playedAt,\s*arcade: isArcadeScreenType[\s\S]{0,260}flushQueue\(\)/.exec(practice)?.[0] ?? "";
  check(queued !== "" && !/clearStageState/.test(queued), "8: offline Practice too (its next round clears them)");
}

console.log(`\nclosed-board-check: ${checks - failures.length} passed, ${failures.length} failed`);
console.log(failures.length ? "FAIL closed-board-check" : "PASS closed-board-check");
process.exit(failures.length ? 1 : 0);
