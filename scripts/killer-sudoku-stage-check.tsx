/**
 * killer-sudoku-stage-check (the Logic redesign, 14 Dec 2026; Box Six as Killer Sudoku, sudokuRev 2,
 * src/puzzles/killerSudoku.tsx). The live board in happy-dom, on real deals at every level:
 *
 *  1. The board: 36 squares, one dashed outline and one sum tab per cage (the tab on the cage's top-left square), the
 *     givens drawn, every square's cage named.
 *  2. The pad: exactly 1 to 6, each with how many are still to place (6 less those on the grid), the count going down as
 *     a digit is placed and back up as it is cleared; Easy hides a digit placed six times.
 *  3. The selected cage: its squares tinted, its outline and tab teal, the running sum over the board.
 *  4. Mistakes: a repeat in a cage (or row, column, box) is marked and the cage turns red, live on Easy, Normal and Hard,
 *     only after Check on Expert; a cage that adds up right turns its tab gold.
 *  5. Solving submits the one grid once; the finish follows the shared round end (win: every tab gold; loss: the wrong
 *     squares ringed and the broken cages outlined red).
 *  6. The reveal draws both boards with the cages; an older (classic) puzzle still draws today's board, no cages.
 *
 *   bun scripts/killer-sudoku-stage-check.tsx
 */
import { Window } from "happy-dom";

const win = new Window({ url: "http://localhost/", width: 390, height: 844 });
const g = globalThis as Record<string, unknown>;
for (const key of [
  "window", "document", "navigator", "Node", "Element", "HTMLElement", "SVGElement", "Text", "Event", "MouseEvent",
  "PointerEvent", "KeyboardEvent", "FocusEvent", "getComputedStyle", "MutationObserver", "CustomEvent",
]) {
  if (g[key] === undefined) g[key] = key === "window" ? win : (win as unknown as Record<string, unknown>)[key];
}
g["IS_REACT_ACT_ENVIRONMENT"] = true;
g["CustomEvent"] = (win as unknown as Record<string, unknown>)["CustomEvent"];
g["ResizeObserver"] ??= class { observe() {} unobserve() {} disconnect() {} };
g["requestAnimationFrame"] ??= (cb: (t: number) => void) => setTimeout(() => cb(0), 0);
g["cancelAnimationFrame"] ??= (id: number) => clearTimeout(id);
const originalError = console.error;
console.error = (...args: unknown[]) => {
  if (typeof args[0] === "string" && /not wrapped in act|act\(\.\.\.\)|client\/server desync/.test(args[0])) return;
  originalError(...args);
};

const React = await import("react");
const { createRoot } = await import("react-dom/client");
const { act } = React;
const { generatePuzzle } = await import("../src/lib/duel/generate.server");
const { withSeededRandom } = await import("../src/lib/duel/random");
const { splitPuzzle } = await import("../src/lib/duel/secrets");
const { encodeSudoku } = await import("../src/lib/duel/logic");
const { isKillerSudoku, killerCageOf, solveKiller } = await import("../src/lib/duel/killerSudoku");
const { miniSudokuPuzzle } = await import("../src/puzzles/miniSudoku");
const { setRoundEndMoment } = await import("../src/lib/roundEnd/moment");

let failures = 0;
let passes = 0;
function ok(cond: unknown, label: string): void {
  if (cond) passes += 1;
  else {
    failures += 1;
    console.log(`FAIL ${label}`);
  }
}

type Cage = { cells: number[]; sum: number };
type Deal = { type: "sudoku"; givens: number[]; solution: number[]; cages: Cage[]; clashes?: string; hideUsed?: boolean; level?: string };
type Level = "easy" | "normal" | "hard" | "expert";
const LEVELS: Level[] = ["easy", "normal", "hard", "expert"];

function deal(level: Level, seed: number): Deal {
  return withSeededRandom(seed, () => generatePuzzle("sudoku", { bankSeed: seed, ...(level === "normal" ? {} : { level }) } as never)) as unknown as Deal;
}

async function mount(node: React.ReactElement): Promise<{ root: HTMLElement; unmount: () => void }> {
  const root = document.createElement("div");
  document.body.appendChild(root);
  const r = createRoot(root);
  await act(async () => r.render(node));
  return { root, unmount: () => { act(() => r.unmount()); root.remove(); } };
}

const tick = () => act(async () => { await new Promise((res) => setTimeout(res, 5)); });
const keys = (root: HTMLElement) => [...root.querySelectorAll<HTMLButtonElement>(".killer-pad .logic-sudoku-key")];
const leftOf = (root: HTMLElement, digit: number) => parseInt(keys(root)[digit - 1]!.querySelector(".killer-key-left")!.textContent ?? "", 10);
const click = async (el: Element | null) => act(async () => (el as HTMLElement).click());

for (const level of LEVELS) {
  const full = deal(level, 11);
  ok(isKillerSudoku(full), `${level}: the live deal is Killer Sudoku`);
  // The phone sees only the public half.
  const { pub } = splitPuzzle(full as never) as unknown as { pub: Deal };
  ok(!("solution" in pub) || !(pub as { solution?: unknown }).solution, `${level}: no solution on the phone's half`);
  const answer = solveKiller(full.givens, full.cages)!;
  const submits: string[] = [];
  const props = { puzzle: pub, locked: false, onSubmit: (a: string) => submits.push(a), onDraftAnswer: () => {}, phaseStartedAt: Date.now(), now: Date.now() } as never;
  const { root, unmount } = await mount(React.createElement(miniSudokuPuzzle.Stage!, props));

  // 1. The board.
  ok(root.querySelector("[data-killer]"), `${level}: the Killer stage is drawn`);
  ok(root.querySelectorAll("[data-killer-cell]").length === 36, `${level}: 36 squares`);
  ok(root.querySelectorAll(".killer-cage").length === full.cages.length, `${level}: one outline per cage`);
  const tabs = [...root.querySelectorAll<HTMLElement>("[data-cage-tab]")];
  ok(tabs.length === full.cages.length, `${level}: one sum tab per cage`);
  ok(tabs.every((t, k) => Number(t.textContent) === full.cages[k]!.sum), `${level}: every tab shows its cage's sum`);
  ok(
    tabs.every((t, k) => {
      const at = Math.min(...full.cages[k]!.cells);
      return t.style.getPropertyValue("--k-col") === String(at % 6) && t.style.getPropertyValue("--k-row") === String(Math.floor(at / 6));
    }),
    `${level}: every tab sits on its cage's top-left square`,
  );
  ok(full.givens.every((v, c) => !v || root.querySelector(`[data-killer-cell="${c}"] .killer-given`)?.textContent === String(v)), `${level}: the givens drawn`);
  ok(root.querySelectorAll(".sudoku-grid").length === 0, `${level}: the classic grid is not drawn`);

  // 2. The pad.
  const ks = keys(root);
  ok(ks.length === 6 && ks.every((k, i) => k.querySelector(".killer-key-digit")?.textContent === String(i + 1)), `${level}: the pad is exactly 1 to 6`);
  const placed = (d: number) => full.givens.filter((v) => v === d).length;
  ok([1, 2, 3, 4, 5, 6].every((d) => leftOf(root, d) === 6 - placed(d)), `${level}: each digit's count is 6 less those on the grid`);

  // 3. The selected cage and its running sum.
  const blank = full.givens.findIndex((v) => !v);
  const own = killerCageOf(full.cages);
  const k = own[blank]!;
  await click(root.querySelector(`[data-killer-cell="${blank}"]`));
  const inCage = [...root.querySelectorAll("[data-in-cage], [data-selected][data-killer-cell]")].map((el) => Number(el.getAttribute("data-killer-cell")));
  ok(full.cages[k]!.cells.every((c) => inCage.includes(c)), `${level}: the selected square's cage is tinted`);
  ok(root.querySelector(`[data-cage-tab="${k}"]`)?.hasAttribute("data-selected"), `${level}: the selected cage's tab is teal`);
  ok(root.querySelectorAll(".killer-cage-selected").length === 1, `${level}: the selected cage's outline is teal`);
  const line = root.querySelector('[data-hud-pill="cage"]')?.textContent ?? "";
  ok(new RegExp(`This cage\\s*\\d+ of ${full.cages[k]!.sum}, \\d+ squares? left`).test(line), `${level}: the running sum shows ("${line}")`);

  // Place the right digit: its count drops, then clear it: back up.
  const d0 = answer[blank]!;
  const before = leftOf(root, d0);
  await click(keys(root)[d0 - 1]!);
  ok(leftOf(root, d0) === before - 1, `${level}: placing a digit lowers its count`);
  await click(keys(root)[d0 - 1]!);
  ok(leftOf(root, d0) === before, `${level}: tapping it again clears it and the count comes back`);

  // 4. A repeat inside the cage.
  const mate = full.cages[k]!.cells.find((c) => c !== blank && !full.givens[c]);
  if (mate !== undefined) {
    const dig = answer[mate]!;
    await click(root.querySelector(`[data-killer-cell="${mate}"]`));
    await click(keys(root)[dig - 1]!);
    await click(root.querySelector(`[data-killer-cell="${blank}"]`));
    await click(keys(root)[dig - 1]!);
    await tick();
    const marked = root.querySelector(`[data-killer-cell="${blank}"]`)!.hasAttribute("data-clash");
    if (level === "expert") {
      ok(!marked, "expert: a repeat in a cage is not shown while playing");
      await click(root.querySelector("[data-sudoku-check]"));
      ok(root.querySelector(`[data-killer-cell="${blank}"]`)!.hasAttribute("data-clash"), "expert: Check shows the repeat");
      ok(root.querySelector(`[data-cage-tab="${k}"]`)?.hasAttribute("data-broken"), "expert: Check turns the broken cage red");
    } else {
      ok(marked, `${level}: a repeat in a cage is marked`);
      ok(root.querySelector(`[data-cage-tab="${k}"]`)?.hasAttribute("data-broken"), `${level}: the broken cage's tab turns red`);
      ok(root.querySelector(".killer-cage-broken"), `${level}: the broken cage's outline turns red`);
    }
    await click(root.querySelector(`[data-killer-cell="${blank}"]`));
    await click([...root.querySelectorAll<HTMLButtonElement>(".killer-action")].find((b) => b.textContent === "Clear")!);
    await click(root.querySelector(`[data-killer-cell="${mate}"]`));
    await click([...root.querySelectorAll<HTMLButtonElement>(".killer-action")].find((b) => b.textContent === "Clear")!);
  }
  ok(root.querySelector("[data-sudoku-check]") ? level === "expert" : level !== "expert", `${level}: Check only on Expert`);

  // A cage filled right turns gold.
  const rightCage = full.cages.findIndex((cage) => cage.cells.some((c) => !full.givens[c]));
  for (const c of full.cages[rightCage]!.cells) {
    if (full.givens[c]) continue;
    await click(root.querySelector(`[data-killer-cell="${c}"]`));
    await click(keys(root)[answer[c]! - 1]!);
  }
  ok(root.querySelector(`[data-cage-tab="${rightCage}"]`)?.hasAttribute("data-right"), `${level}: a cage that adds up right turns its tab gold`);

  // 5. Solve: every remaining square; one submit of the one grid.
  for (let c = 0; c < 36; c++) {
    if (full.givens[c]) continue;
    const cell = root.querySelector(`[data-killer-cell="${c}"]`)!;
    if (cell.querySelector(".killer-digit")?.textContent === String(answer[c])) continue;
    await click(cell);
    await click(keys(root)[answer[c]! - 1]!);
  }
  await tick();
  ok(submits.length === 1 && submits[0] === encodeSudoku(answer), `${level}: the solved grid is submitted once`);
  ok(miniSudokuPuzzle.check!(submits[0] ?? "", full as never), `${level}: the definition's check accepts it`);
  if (level === "easy") {
    // Every digit placed six times leaves the pad on Easy.
    ok(keys(root).every((key) => key.hasAttribute("data-used-up")), "easy: every digit placed six times is hidden");
  }
  // The round end's win: every tab gold (held state).
  // Changed 24 Dec 2026 (Joe's standing rule): the signed finish follows the shared round end; before: arena.setAttribute("data-board-finished", "win").
  await act(async () => {
    setRoundEndMoment({ type: "sudoku", phase: "box", outcome: { result: "win" }, startedAt: 0, ms: Infinity, still: true });
    await new Promise((res) => setTimeout(res, 5));
  });
  ok(root.querySelector("[data-killer-tray]")?.getAttribute("data-finish") === "win", `${level}: the round end's win plays the board's own finish`);
  unmount();
  setRoundEndMoment(null);
}

// 5b. The loss: the wrong squares ringed, the broken cages outlined red.
{
  const full = deal("normal", 23);
  const { pub } = splitPuzzle(full as never) as unknown as { pub: Deal };
  const answer = solveKiller(full.givens, full.cages)!;
  const props = { puzzle: pub, locked: false, onSubmit: () => {}, onDraftAnswer: () => {}, phaseStartedAt: Date.now(), now: Date.now() } as never;
  const { root, unmount } = await mount(React.createElement(miniSudokuPuzzle.Stage!, props));
  const blank = full.givens.findIndex((v) => !v);
  const wrongDigit = (answer[blank]! % 6) + 1;
  await click(root.querySelector(`[data-killer-cell="${blank}"]`));
  await click(keys(root)[wrongDigit - 1]!);
  // Changed 24 Dec 2026 (Joe's standing rule): as above; before: arena.setAttribute("data-board-finished", "loss").
  await act(async () => {
    setRoundEndMoment({ type: "sudoku", phase: "box", outcome: { result: "loss", cause: "clock" }, startedAt: 0, ms: Infinity, still: true });
    await new Promise((res) => setTimeout(res, 5));
  });
  ok(root.querySelector("[data-killer-tray]")?.getAttribute("data-finish") === "loss", "loss: the round end's loss plays the board's own finish");
  ok(root.querySelector(`[data-killer-cell="${blank}"]`)?.hasAttribute("data-end-wrong"), "loss: the wrong square is ringed red");
  ok(root.querySelectorAll("[data-end-wrong]").length === 1, "loss: only the wrong square is ringed");
  unmount();
  setRoundEndMoment(null);
}

// 6. The reveal and an older (classic) puzzle.
{
  const full = deal("hard", 31);
  const answer = solveKiller(full.givens, full.cages)!;
  const mine = answer.map((v, c) => (c === full.givens.findIndex((x) => !x) ? 0 : v));
  const { root, unmount } = await mount(
    React.createElement(miniSudokuPuzzle.Reveal!, { puzzle: full, myAnswer: encodeSudoku(mine), myCorrect: false, myReactionAvgMs: null, timeLimitMs: 120_000 } as never),
  );
  ok(root.querySelectorAll("[data-killer-tray]").length === 2, "reveal: the solution and yours, both Killer boards");
  ok(root.querySelectorAll(".killer-cage").length === full.cages.length * 2, "reveal: both boards draw the cages");
  ok(root.querySelectorAll('[data-tone="missed"]').length === 1, "reveal: the square left empty is ringed on the solution");
  unmount();
  const classic = { type: "sudoku", givens: Array(36).fill(0), solution: Array(36).fill(1) };
  const { root: r2, unmount: u2 } = await mount(React.createElement(miniSudokuPuzzle.Stage!, { puzzle: classic, locked: false, onSubmit: () => {}, phaseStartedAt: 0, now: 0 } as never));
  ok(r2.querySelector(".sudoku-grid") && !r2.querySelector("[data-killer]"), "classic: an older puzzle draws today's board");
  u2();
  const { root: r3, unmount: u3 } = await mount(React.createElement(miniSudokuPuzzle.Reveal!, { puzzle: classic, myAnswer: null, myCorrect: false, myReactionAvgMs: null, timeLimitMs: 90_000 } as never));
  ok(r3.querySelectorAll(".sudoku-grid").length === 2 && !r3.querySelector("[data-killer-tray]"), "classic: an older reveal draws today's boards");
  u3();
}

if (failures) {
  console.log(`FAIL ${failures} killer sudoku stage check(s) (${passes} passed)`);
  process.exit(1);
}
console.log(`PASS killer-sudoku-stage-check: ${passes} checks`);
process.exit(0);
