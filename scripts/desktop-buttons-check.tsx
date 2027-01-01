/**
 * On-screen buttons on a computer (stage 2a PR 5, 29 Nov 2026; src/lib/gameFrame/desktopButtons.ts, src/components/frame/KeyHints.tsx).
 * happy-dom, ~2 s. Fails unless:
 *  1. every game with on-screen DOM buttons (THUMB_ROW `buttons`) has a line, and only those do;
 *  2. the pads that hide are exactly the direction-only pads: the games whose stage draws the shared ArrowPad, plus Fission's ◀ ▶; each is fully
 *     playable from the keyboard (its key list holds the arrows), a game that hides "on a computer" (not only with the keys on) plays by dragging
 *     on its board too, and Topsy-Turvy and Fission (mouse-only moves are the pad's) keep the pad in the Mouse scheme;
 *  3. phones are untouched: with no scheme (a phone, a tablet, a demo) no pad hides and no hint shows;
 *  4. every hint key is a key the game really has (its desktopKeys entry, or the stage's own key handler for the two the intro list lacks), and
 *     a game's hints reach only buttons in a `data-game-controls` row (board cells never get one);
 *  5. applying hints works on a real DOM: the right keys on the right buttons, none outside a controls row, removal on `clearKeyHints`;
 *  6. the look: hint and hide rules exist, the hint is a corner badge that does not resize its button, GameLayout wires both;
 *  7. Lightbender has no Undo (laserRev 5): no key list, hint or button for it, and Z and Backspace change nothing on the mounted stage (R still
 *     resets, so the keys are live there; an older round, which has the button, still undoes).
 *  8. Island Link and Loopline: Z takes back one move and R clears the board on the mounted stage, and their Undo and Reset buttons are hinted so.
 *
 *   bun scripts/desktop-buttons-check.tsx
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { Window } from "happy-dom";

const ROOT = join(import.meta.dir, "..");
const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

const { DESKTOP_BUTTONS, desktopButtonsOf, hiddenPadFor, hintFor, keyHintsOn } = await import("../src/lib/gameFrame/desktopButtons");
const { THUMB_ROW } = await import("../src/lib/gameFrame/thumbRow");
const { DESKTOP_KEYS } = await import("../src/lib/desktopKeys");
const { applyKeyHints, clearKeyHints, syncBadges } = await import("../src/components/frame/KeyHints");
const { ACTIVE_PUZZLE_TYPES } = await import("../src/lib/duel/registry");

// 1. Coverage.
const wantButtons = Object.entries(THUMB_ROW).filter(([, k]) => k === "buttons").map(([t]) => t).sort();
const have = Object.keys(DESKTOP_BUTTONS).sort();
check(wantButtons.every((t) => have.includes(t)), `every game with on-screen buttons has a line (missing: ${wantButtons.filter((t) => !have.includes(t)).join(", ")})`);
check(have.every((t) => wantButtons.includes(t)), `only games with on-screen buttons have a line (extra: ${have.filter((t) => !wantButtons.includes(t)).join(", ")})`);

// 2. The hidden pads.
const active = new Set(ACTIVE_PUZZLE_TYPES as string[]);
const stageFiles = readdirSync(join(ROOT, "src/puzzles")).filter((f) => f.endsWith(".tsx"));
const padGames = new Set<string>();
for (const f of stageFiles) {
  const src = read(`src/puzzles/${f}`);
  if (!/<ArrowPad\b/.test(src)) continue;
  for (const m of src.matchAll(/\btype:\s*"([a-z0-9]+)"/g)) if (active.has(m[1]!)) padGames.add(m[1]!);
}
const hiding = have.filter((t) => DESKTOP_BUTTONS[t]!.mode === "hide").sort();
check(JSON.stringify([...padGames, "burst"].sort()) === JSON.stringify(hiding), `the hidden pads are the ArrowPad games plus Fission (hidden: ${hiding.join(", ")}; ArrowPad: ${[...padGames].sort().join(", ")})`);
for (const type of hiding) {
  const line = DESKTOP_BUTTONS[type]!;
  if (line.mode !== "hide") continue;
  const keys = (DESKTOP_KEYS as Record<string, readonly (readonly [string, string])[]>)[type] ?? [];
  const flat = keys.map((k) => k[0]).join(" ");
  check(type === "burst" ? /←\s*→/.test(flat) : /←\s*→\s*↑\s*↓/.test(flat), `${type}: the keyboard moves it (key list: ${flat})`);
  check(line.how.length > 20, `${type}: says how it is played without the pad`);
  const stage = stageFiles.map((f) => read(`src/puzzles/${f}`)).find((s) => new RegExp(`type:\\s*"${type}"`).test(s)) ?? "";
  const drags = /useSwipe|onPointerDown/.test(stage);
  if (line.when === "desktop") check(drags, `${type}: hides in both schemes, so the board itself must take a drag or swipe`);
  else check(type === "burst" || type === "gravity", `${type}: only Fission and Topsy-Turvy (whose pad is the mouse's only way to move) keep the pad in the Mouse scheme`);
}

// 3. Phones.
for (const type of Object.keys(DESKTOP_BUTTONS)) {
  check(hiddenPadFor(type, null) === null && keyHintsOn(type, null) === false, `${type}: a phone (no scheme) hides nothing and shows no hint`);
}
check(hiddenPadFor("maze", "keys") === "arrows" && hiddenPadFor("maze", "mouse") === "arrows", "Labyrinth's pad hides with the keys or the mouse");
check(hiddenPadFor("gravity", "keys") === "arrows" && hiddenPadFor("gravity", "mouse") === null, "Topsy-Turvy's pad hides with the keys and returns in the Mouse scheme");
check(hiddenPadFor("burst", "keys") === "pad" && hiddenPadFor("burst", "mouse") === null, "Fission's pad hides with the keys and returns in the Mouse scheme");
check(hiddenPadFor("sudoku", "keys") === null && hiddenPadFor(undefined, "keys") === null, "a choice pad never hides");
check(keyHintsOn("sudoku", "keys") && !keyHintsOn("sudoku", "mouse") && !keyHintsOn("maze", "keys") && !keyHintsOn("sudoku", null), "hints show for a keeping game with the keys on, never in the Mouse scheme or for a hidden pad");

// 4. Hints are keys the game has.
const SOURCE_KEYS: Record<string, { key: string; file: string; pattern: RegExp }[]> = {
  fillomino: [{ key: "0", file: "src/puzzles/fillomino.tsx", pattern: /key === "0"/ }],
  letterwheel: [{ key: "Esc", file: "src/puzzles/letterWheel.tsx", pattern: /key === "Escape"/ }],
};
function backed(type: string, key: string): boolean {
  const entry = (DESKTOP_KEYS as Record<string, readonly (readonly [string, string])[]>)[type] ?? [];
  const flat = entry.map((k) => k[0]).join(" ");
  if (key === "⌫") return /Backspace|Delete/.test(flat);
  if (key === "WASD") return /W A S D/.test(flat);
  if (/^[0-9]$/.test(key)) {
    for (const m of flat.matchAll(/(\d)–(\d)/g)) if (Number(key) >= Number(m[1]) && Number(key) <= Number(m[2])) return true;
    if (flat.includes(key)) return true;
  } else if (flat.split(/[\s/,]+/).includes(key) || flat.includes(key)) return true;
  const alt = SOURCE_KEYS[type]?.find((s) => s.key === key);
  return Boolean(alt && alt.pattern.test(read(alt.file)));
}
const SAMPLE_TEXT: Record<string, string[]> = {
  curling: ["↻ In", "↺ Out", "Throw"], homerun: ["Contact", "Power"], inkbridge: ["Undo", "Clear", "Drop"], // Changed 1 Jan 2027 (routine consequence of inkRev 22): its three buttons
 
  mahjong: ["↶ Undo · free", "⤺ Reset · free"], minigolf: ["Putt", "Chip"], orbit: ["SET CHECKPOINT"], pool: ["Spin: centre"],
  bridges: ["Undo", "Reset"], fences: ["Undo", "Reset"], bomb: ["Defuse", "Reset"], spotdiff: ["Next picture"], fillomino: ["5", "Eraser"],
  minesweeper: ["Reveal", "⚑ Flag"], safe: ["Try"], sudoku: ["4", "Pencil", "Clear"], tower: ["Undo", "Reset"], trail: ["Undo", "Reset"],
  tubes: ["Undo", "Reset"], checkout: ["Undo", "Throw"], kakuro: ["8", "Pencil", "Clear"],
  numline: ["Place"], blockparty: ["Undo", "Reset"], laser: ["Fire", "Reset"], unblock: ["Undo", "Reset"],
  letterwheel: ["Submit", "Clear letters", "Shuffle letters"], strikeout: ["Delete", "Solve"], tilegrid: ["Done"], wordhunt: ["Submit"],
  wordsearch: ["Done"], wordsmith: ["Enter", "Clear"],
  // Changed 25 Dec 2026 (Joe's standing rule): Tally, Operator, Brimful and Eagle Eye's buttons are retired with their games; the December games' buttons are read.
  circuit: ["Hold for overdrive"], flow: ["Undo", "Undo, free", "Reset"], rings: ["Undo", "Reset", "Turn left", "Turn right"],
  bintoss: ["Drag here to cancel"], numpyramid: ["Undo", "Skip"], trio: ["Undo", "Reset"],
};
for (const [type, texts] of Object.entries(SAMPLE_TEXT)) {
  const line = desktopButtonsOf(type);
  check(line?.mode === "keep", `${type}: keeps its pad`);
  for (const text of texts) {
    const row = /^[0-9]$/.test(text) || text === "Pencil" || text === "Clear" || text === "Eraser" || text === "⌫" ? (type === "countup" ? "input" : "numbers") : /^[+−×÷]$/.test(text) ? "operators" : "actions";
    const key = hintFor(type, text, row, 0);
    if (key) check(backed(type, key), `${type}: the hint "${key}" on "${text}" is a key the game has`);
  }
}
check(hintFor("flood", "Magenta", "colours", 2) === "3" && hintFor("flood", "Blue", "tower", 2) === null, "Colour Flood's pots are hinted 1–5 by place, only in the colours row");
check(hintFor("sudoku", "4", "numbers", 3) === null && hintFor("kakuro", "7", "numbers", 6) === null && hintFor("countup", "Enter", "input", 0) === null && hintFor("countup", "⌫", "input", 0) === null && hintFor("equation", "+", "operators", 0) === null && hintFor("wordsmith", "Enter", "actions", 2) === null, "no badge where the key is the button's own label (digits, operators, Enter, ⌫), Joe 30 Nov 2026");
check(hintFor("sudoku", "Pencil", "numbers", 6) === "P" && hintFor("sudoku", "Clear", "numbers", 7) === "⌫" && hintFor("kakuro", "Pencil", "numbers", 5) === "P", "Pencil and Clear are hinted P and ⌫: a badge beside the label, never instead of it");
check(hintFor("codeword", "Q", "keypad", 0) === null && hintFor("strikeout", "Q", "keypad", 0) === null, "letter keypads get no hint (the key is the letter)");
// Joe's approval, 25 Dec 2026: both games' keys work (part 8 presses them), so their buttons say so.
for (const type of ["bridges", "fences"]) check(hintFor(type, "Undo", "actions", 0) === "Z" && hintFor(type, "Reset", "actions", 1) === "R", `${type}: Undo and Reset are hinted Z and R`);
// Changed 25 Dec 2026 (Joe's standing rule): Shikaku's Z and R work since the desktop pass, so its buttons say so; Integer Pyramid's Undo and Skip have no key.
check(hintFor("shikaku", "Undo", "actions", 0) === "Z" && hintFor("shikaku", "Reset", "actions", 1) === "R", "Shikaku's Undo and Reset are hinted Z and R");
check(hintFor("numpyramid", "Undo", "actions", 0) === null && hintFor("numpyramid", "Skip", "actions", 1) === null, "buttons with no key get no hint (Integer Pyramid)");

// 5. On a real DOM.
const win = new Window();
const doc = win.document;
doc.body.innerHTML = `
  <div id="region">
    <div data-game-controls="numbers"><button>4</button><button>Pencil</button><button>Clear</button></div>
    <div data-game-controls="actions"><button>Undo</button><button>Reset</button></div>
    <div class="board"><button>4</button><button aria-label="Row 1 column 2">Pencil</button></div>
  </div>`;
const region = doc.getElementById("region")! as unknown as ParentNode;
const n = applyKeyHints(region, "sudoku");
const hints = [...doc.querySelectorAll("[data-key-hint]")].map((b) => `${b.textContent}=${b.getAttribute("data-key-hint")}`).join(" ");
check(n === 2 && hints === "Pencil=P Clear=⌫", `sudoku hints land on the numbers row only, and not on a digit that is its own key (${hints})`);
check(doc.querySelectorAll(".board [data-key-hint]").length === 0 && doc.querySelectorAll('[data-game-controls="actions"] [data-key-hint]').length === 0, "board buttons and Undo / Reset (no key in Box Six) get no hint");
applyKeyHints(region, "sudoku");
check(doc.querySelectorAll("[data-key-hint]").length === 2, "applying twice changes nothing");
// The badges live in a layer, never in a button.
{
  applyKeyHints(region, "sudoku");
  const rootEl = doc.getElementById("region")! as unknown as HTMLElement;
  const before = [...doc.querySelectorAll("button")].map((b) => b.innerHTML).join("|");
  const layer = doc.createElement("div") as unknown as HTMLElement;
  rootEl.appendChild(layer);
  const made = syncBadges(rootEl, layer);
  const after = [...doc.querySelectorAll("button")].map((b) => b.innerHTML).join("|");
  const badges = [...layer.children].map((c) => c.textContent).join(" ");
  check(made === 2 && badges === "P ⌫" && [...layer.children].every((c) => c.getAttribute("aria-hidden") === "true" && c.hasAttribute("data-key-badge")), `the layer holds one aria-hidden badge a hinted button (${badges})`);
  check(before === after && !/data-key-badge/.test(after), "drawing the badges changes no button's content: its own label stays");
  check(doc.querySelectorAll("[data-key-hint]").length === 2 && [...doc.querySelectorAll("[data-key-hint]")].every((b) => !layer.contains(b)), "no button is inside the badge layer");
  clearKeyHints(region);
  layer.remove();
}
clearKeyHints(region);
check(doc.querySelectorAll("[data-key-hint]").length === 0, "clearKeyHints removes every hint");
check(applyKeyHints(region, "maze") === 0, "a game with a hidden pad gets no hints");
doc.body.innerHTML = `<div id="r2"><button data-game-controls="overdrive">Hold for overdrive</button><button data-game-controls="actions" disabled>Try</button></div>`;
const r2 = doc.getElementById("r2")! as unknown as ParentNode;
// Changed 25 Dec 2026 (Joe's standing rule): Eagle Eye is retired; Circuit Duel's overdrive button is its row too; before: symscan's Submit, Enter.
check(applyKeyHints(r2, "circuit") === 1 && doc.querySelector("button")!.getAttribute("data-key-hint") === "O", "a controls row that is itself a button (Circuit Duel's overdrive) gets its hint");
check(applyKeyHints(r2, "safe") === 1 && doc.querySelectorAll("button")[1]!.getAttribute("data-key-hint") === "Enter", "Safe Cracker's Try (a button that is the row) is hinted Enter");

// 6. The look and the wiring.
const css = read("src/components/frame/desktop-buttons.css").replace(/\/\*[\s\S]*?\*\//g, "");
check(/\[data-pad-hidden="arrows"\] \[data-game-controls="arrows"\]/.test(css) && /\[data-pad-hidden="pad"\] \[data-game-controls="pad"\]/.test(css) && /display: none/.test(css), "the hide rules name the arrows pad and Fission's pad only (never an Undo / Reset row)");
check(/\[data-key-hints\]\s*\{[^}]*pointer-events: none/.test(css) && /\[data-key-badge\]\s*\{[^}]*position: absolute/.test(css), "the badges sit in an absolute layer that takes no taps");
check(!/::(after|before)/.test(css) && !/\[data-key-hint\]/.test(css), "no rule touches a button's own pseudo-elements or the hinted attribute (a game draws its label with them)");
check(!/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(css), "the CSS writes no colour of its own");
// No keep-game hint replaces or repeats its label.
for (const [t, line] of Object.entries(DESKTOP_BUTTONS)) {
  if (line.mode !== "keep") continue;
  for (const text of SAMPLE_TEXT[t] ?? []) {
    const k = hintFor(t, text, /^[0-9]$/.test(text) ? "numbers" : "actions", 0);
    check(k === null || k.toLowerCase() !== text.toLowerCase(), `${t}: "${text}" never gets a badge that repeats its label`);
  }
}
const shell = read("src/components/duel/PhoneShell.tsx");
check(/hiddenPadFor\(type, scheme\)/.test(shell) && /useKeyHints\(regionRef, type, /.test(shell) && /data-pad-hidden=\{padHidden \?\? undefined\}/.test(shell), "GameLayout wires the hide attribute and the hints from the control scheme");

// 7. Lightbender has no Undo: the key does nothing. The real stage, on a mouse-and-keyboard device.
check(!DESKTOP_KEYS.laser!.some(([key, does]) => /\bZ\b|Backspace/.test(key) || /undo/i.test(does)), "laser: the key list has no Undo");
check(hintFor("laser", "Undo", "actions", 1) === null, "laser: Undo gets no key hint");
{
  const g = globalThis as Record<string, unknown>;
  const page = win as unknown as Record<string, unknown>;
  g["window"] = win;
  for (const key of ["document", "navigator", "Node", "Element", "HTMLElement", "SVGElement", "Text", "getComputedStyle", "MutationObserver", "ResizeObserver", "requestAnimationFrame", "cancelAnimationFrame", "KeyboardEvent", "PointerEvent"]) g[key] ??= page[key];
  for (const key of ["Event", "CustomEvent"]) g[key] = page[key];
  g["IS_REACT_ACT_ENVIRONMENT"] = true;
  page["matchMedia"] = (query: string) => ({ matches: /hover: hover/.test(query), media: query, addEventListener() {}, removeEventListener() {} });
  const SIDE = 400;
  for (const prop of ["clientWidth", "clientHeight", "offsetWidth", "offsetHeight"]) Object.defineProperty(win.HTMLElement.prototype, prop, { configurable: true, get: () => SIDE });
  win.Element.prototype.getBoundingClientRect = () => new win.DOMRect(0, 0, SIDE, SIDE);
  const React = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { roomDeal } = await import("./pattern-dec22-lib");
  const { pinPrePatternDec22 } = await import("../src/lib/duel/patternDec22");
  const { laserPuzzle } = await import("../src/puzzles/laser");
  const { act } = React;

  /** Places a mirror, presses `keys`, and gives the mirrors and the answer log before and after. */
  const play = async (rev: 5 | 4, keys: string[]) => {
    const was = pinPrePatternDec22(rev === 4);
    const puzzle = roomDeal("laser", "normal", 7);
    pinPrePatternDec22(was);
    if (puzzle.type !== "laser") throw new Error("not a Lightbender deal");
    const host = doc.createElement("div");
    doc.body.appendChild(host);
    const root = createRoot(host as unknown as Element);
    let log = "";
    await act(async () => {
      root.render(React.createElement(laserPuzzle.Stage, { puzzle, locked: false, onSubmit: () => {}, onDraftAnswer: (a: string) => (log = a), stateKey: `buttons-${rev}-${keys.join("")}`, phaseStartedAt: Date.now() } as never));
    });
    const fixed = new Set([puzzle.source, ...puzzle.gems, ...puzzle.bombs, ...puzzle.blocks, ...(puzzle.splitters ?? [])]);
    const cell = Array.from({ length: 100 }, (_, i) => i).find((c) => !fixed.has(c))!;
    const board = host.querySelector(rev === 5 ? "[data-light-board]" : ".laser-board");
    await act(async () => {
      const at = { clientX: ((cell % 10) + 0.5) * (SIDE / 10), clientY: (Math.floor(cell / 10) + 0.5) * (SIDE / 10) };
      board?.dispatchEvent(new win.PointerEvent("pointerdown", { bubbles: true, cancelable: true, ...at }));
    });
    const seen = () => ({ mirrors: [...host.querySelectorAll("[data-mirror]")].map((m) => m.getAttribute("data-mirror")).join(" "), log });
    const before = seen();
    for (const key of keys)
      await act(async () => {
        const press = new win.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
        // The stage listens only to a real key press.
        Object.defineProperty(press, "isTrusted", { value: true });
        win.dispatchEvent(press);
      });
    const after = seen();
    const undoButton = [...host.querySelectorAll("button")].some((b) => /undo/i.test(`${b.textContent} ${b.getAttribute("aria-label")}`));
    await act(async () => root.unmount());
    host.remove();
    return { rev: puzzle.laserRev, before, after, undoButton };
  };
  const now = await play(5, ["z", "Backspace"]);
  check(now.rev === 5 && now.before.mirrors === "/" && now.before.log !== "", `laser: the check's own mirror is placed on a laserRev 5 round (${JSON.stringify(now)})`);
  check(!now.undoButton, "laser: no Undo button");
  check(JSON.stringify(now.after) === JSON.stringify(now.before), `laser: Z and Backspace do nothing (${JSON.stringify(now)})`);
  const reset = await play(5, ["r"]);
  check(reset.before.mirrors === "/" && reset.after.mirrors === "", `laser: R still resets, so the keys are live (${JSON.stringify(reset)})`);
  const old = await play(4, ["z"]);
  check(old.rev === 4 && old.undoButton && old.before.mirrors === "/" && old.after.mirrors === "", `laser: an older round keeps its Undo (${JSON.stringify(old)})`);

  // 8. Island Link and Loopline: Z and R really work, on the real stages.
  const { bridgesPuzzle } = await import("../src/puzzles/bridges");
  const { fencesPuzzle } = await import("../src/puzzles/fences");
  const { bridgePairs } = await import("../src/lib/duel/bridges");
  type Point = [number, number];
  /** Makes two moves by pointer, then presses `key` (none: nothing pressed). The board is read from the answer it sends. */
  const keyed = async (type: "bridges" | "fences", key: string | null) => {
    const puzzle = roomDeal(type, "normal", 7);
    const host = doc.createElement("div");
    doc.body.appendChild(host);
    const root = createRoot(host as unknown as Element);
    let board = "";
    const Stage = (type === "bridges" ? bridgesPuzzle : fencesPuzzle).Stage;
    await act(async () => {
      root.render(React.createElement(Stage, { puzzle, locked: false, onSubmit: () => {}, onDraftAnswer: (a: string) => (board = a), stateKey: `keys-${type}-${key}`, phaseStartedAt: Date.now() } as never));
    });
    // The gestures to try: a drag between two islands, or a tap on the grid.
    const gestures: [Point, Point][] = [];
    if (puzzle.type === "bridges") {
      const at = (cell: number): Point => [((cell % puzzle.size) + 0.5) * (SIDE / puzzle.size), (Math.floor(cell / puzzle.size) + 0.5) * (SIDE / puzzle.size)];
      for (const p of bridgePairs(puzzle.islands, puzzle.size)) gestures.push([at(puzzle.islands[p.a]!.cell), at(puzzle.islands[p.b]!.cell)]);
    } else for (const y of [80, 200, 320]) for (const x of [80, 200, 320]) gestures.push([[x, y], [x, y]]);
    const svg = [...host.querySelectorAll("svg")].find((s) => s.querySelector(type === "bridges" ? "[data-island]" : "[data-clue]"));
    const send = async (name: string, [clientX, clientY]: Point) =>
      act(async () => {
        svg?.dispatchEvent(new win.PointerEvent(name, { bubbles: true, cancelable: true, clientX, clientY }));
      });
    const empty = board;
    const seen: string[] = [];
    for (const [from, to] of gestures) {
      if (seen.length === 2) break;
      const was = board;
      await send("pointerdown", from);
      if (from !== to && (from[0] !== to[0] || from[1] !== to[1])) await send("pointermove", to);
      await send("pointerup", to);
      if (board !== was) seen.push(board);
    }
    const n = applyKeyHints(host as unknown as ParentNode, type);
    const hinted = [...host.querySelectorAll("[data-key-hint]")].map((b) => `${b.textContent?.trim()}=${b.getAttribute("data-key-hint")}`).join(" ");
    if (key !== null)
      await act(async () => {
        const press = new win.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
        Object.defineProperty(press, "isTrusted", { value: true });
        win.dispatchEvent(press);
      });
    const after = board;
    await act(async () => root.unmount());
    host.remove();
    return { n, hinted, empty, one: seen[0], two: seen[1], after };
  };
  for (const type of ["bridges", "fences"] as const) {
    const still = await keyed(type, null);
    check(still.two !== undefined && still.one !== still.empty && still.two !== still.one && still.after === still.two, `${type}: the check's own two moves are on the board (${JSON.stringify(still)})`);
    check(still.n === 2 && still.hinted === "Undo=Z Reset=R", `${type}: the stage's own Undo and Reset carry the hints Z and R (${still.hinted})`);
    const z = await keyed(type, "z");
    check(z.one !== undefined && z.two !== z.one && z.after === z.one, `${type}: Z takes back the last move and only that (${JSON.stringify(z)})`);
    const r = await keyed(type, "r");
    const blank = (b: string | undefined) => b !== undefined && !/[1-9]/.test(b);
    check(!blank(r.two) && blank(r.after), `${type}: R clears the board (${JSON.stringify(r)})`);
  }
}

if (failures.length) {
  console.error(`FAIL desktop-buttons-check: ${failures.length} failed, ${passes} passed`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`PASS desktop-buttons-check: ${passes} of ${passes} assertions`);
