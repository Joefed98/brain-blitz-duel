/**
 * The thumb row (stage 2a PR 3, 29 Nov 2026; src/lib/gameFrame/thumbRow.ts, src/components/frame/ThumbRow.tsx). happy-dom, ~2 s. Fails
 * unless:
 *  1. the table has a line for every active game and for nothing else, each `buttons`, `drawn` or `none`;
 *  2. the table matches the stages' source: a game whose stage (or the whole-puzzle component it uses) has DOM buttons
 *     (`data-game-controls` rows other than a status readout, ArrowPad, LetterKeypad, NumberEntry) is `buttons`, one that draws its
 *     buttons in the world (the card games' Undo / Reset / Hint) is `drawn`, a game with a tray of draggable pieces and nothing else is
 *     `none`, so a stage that gains buttons fails until it has a line;
 *  3. the row works: with a game's buttons moved in through <ThumbRow> they sit inside the frame's row, with nothing moved in the row is
 *     empty (and its CSS draws nothing, so it adds no height or gap), and <ThumbRow> without a row (an intro, a reveal, a demo) draws
 *     its buttons where they are written;
 *  4. GameLayout draws the row only for a game in the table and gives games the row through the context; the row's buttons are
 *     held to 44 px targets.
 *
 *   bun scripts/thumb-row-check.tsx
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

const { ACTIVE_PUZZLE_TYPES, puzzleDef } = await import("../src/lib/duel/registry");
const { THUMB_ROW, hasThumbRow, thumbRowKindOf } = await import("../src/lib/gameFrame/thumbRow");

// 1. The table covers the active games exactly.
const active = new Set(ACTIVE_PUZZLE_TYPES as string[]);
const listed = new Set(Object.keys(THUMB_ROW));
check([...active].every((t) => listed.has(t)), `every active game has a line (missing: ${[...active].filter((t) => !listed.has(t)).join(", ")})`);
check([...listed].every((t) => active.has(t)), `only active games have a line (extra: ${[...listed].filter((t) => !active.has(t)).join(", ")})`);
check(Object.values(THUMB_ROW).every((k) => k === "buttons" || k === "drawn" || k === "none"), "every line is buttons, drawn or none");
check(hasThumbRow("tilt") === false && hasThumbRow("laser") === true /* Changed 25 Dec 2026 (Joe's standing rule): "equation" is retired, so it has no line */ && hasThumbRow(undefined) === false && thumbRowKindOf("freecell") === "drawn", "hasThumbRow is true only for a DOM-buttons game; an unknown game has none");

// 2. The table against the source.
const stageFiles = readdirSync(join(ROOT, "src/puzzles")).filter((f) => f.endsWith(".tsx"));
const byType = new Map<string, string>();
for (const f of stageFiles) {
  for (const m of read(`src/puzzles/${f}`).matchAll(/\btype:\s*"([a-z0-9]+)"/g)) if (!byType.has(m[1]!)) byType.set(m[1]!, f);
}
const WHOLE = ["BlockPartyPuzzle", "UnblockPuzzle", "WordHuntPuzzle", "WordsmithPuzzle", "WordSearchPuzzle", "TileGridPuzzle"];
for (const type of active) {
  const file = byType.get(type);
  const category = String(puzzleDef(type as never).category);
  if (!file) {
    check(THUMB_ROW[type] === "none", `${type} (${category}) has no stage file of its own and is none`);
    continue;
  }
  const src = read(`src/puzzles/${file}`);
  const dom = new Set<string>();
  const scan = (s: string) => {
    for (const m of s.matchAll(/data-game-controls="([a-z-]+)"/g)) if (m[1] !== "status") dom.add(m[1]!);
    // Changed 25 Dec 2026 (Joe's standing rule): the signed looks' bottom buttons are a row too (components/frame/Placement.tsx); before: not read.
    if (/<PlayActions/.test(s)) dom.add("play actions");
    if (/<ArrowPad/.test(s)) dom.add("arrow pad");
    if (/<LetterKeypad/.test(s)) dom.add("letter keypad");
    if (/<NumberEntry/.test(s)) dom.add("number entry");
  };
  scan(src);
  for (const im of src.matchAll(/from "@\/components\/puzzles\/([A-Za-z]+)"/g)) {
    if (!WHOLE.includes(im[1]!)) continue;
    const p = `src/components/puzzles/${im[1]}.tsx`;
    if (existsSync(join(ROOT, p))) scan(read(p));
  }
  const rendererPath = `src/lib/arcade/cards/${file.replace(".tsx", ".renderer.ts")}`;
  const drawn = /cardButtons|drawCardButton|drawThumbButton/.test(src) || (existsSync(join(ROOT, rendererPath)) && /cardButtons/.test(read(rendererPath)));
  const trayOnly = dom.size === 1 && dom.has("tray");
  const want = drawn ? "drawn" : dom.size && !trayOnly ? "buttons" : "none";
  check(THUMB_ROW[type] === want, `${type}: the table says ${THUMB_ROW[type]}, the stage's source says ${want} (${[...dom].join(", ") || "no buttons"})`);
}

// 3. The row itself, in a page.
const { Window } = await import("happy-dom");
const win = new Window({ url: "https://joulz.uk/" });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event"]) {
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: (win as unknown as Record<string, unknown>)[key] });
}
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const React = await import("react");
const { act, useState } = await import("react");
const { createRoot } = await import("react-dom/client");
const { ThumbRow, ThumbRowContext, ThumbRowHost } = await import("../src/components/frame/ThumbRow");

function Column({ withButtons, withHost }: { withButtons: boolean; withHost: boolean }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  return React.createElement(
    "div",
    { "data-column": "" },
    React.createElement(ThumbRowContext.Provider, { value: withHost ? host : null }, withButtons ? React.createElement(ThumbRow, null, React.createElement("button", { "data-undo": "" }, "Undo"), React.createElement("button", { "data-reset": "" }, "Reset")) : null),
    withHost ? React.createElement(ThumbRowHost, { setNode: setHost }) : null,
  );
}
async function draw(withButtons: boolean, withHost: boolean) {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host as unknown as HTMLElement);
  await act(async () => root.render(React.createElement(Column, { withButtons, withHost })));
  return { host: host as unknown as HTMLElement, unmount: () => act(async () => root.unmount()) };
}
let page = await draw(true, true);
const row = page.host.querySelector("[data-thumb-row]");
check(Boolean(row?.querySelector("[data-undo]") && row?.querySelector("[data-reset]")), "buttons moved in through <ThumbRow> sit inside the frame's row");
check(row?.getAttribute("role") === "group" && row?.getAttribute("aria-label") === "Controls", "the row is a labelled group");
await page.unmount();
page = await draw(false, true);
check(page.host.querySelector("[data-thumb-row]")?.children.length === 0 && (page.host.querySelector("[data-thumb-row]")?.innerHTML ?? "x") === "", "with nothing moved in the row is empty");
await page.unmount();
page = await draw(true, false);
check(!page.host.querySelector("[data-thumb-row]") && Boolean(page.host.querySelector("[data-column] > [data-undo]")), "with no row (an intro, a reveal, a demo) <ThumbRow> draws its buttons where they are written");
await page.unmount();

// 4. The wiring and the CSS.
const css = read("src/components/frame/thumb-row.css").replace(/\/\*[\s\S]*?\*\//g, "");
check(/\.frame-thumb-row:empty\s*\{\s*display:\s*none;/.test(css), "an empty row is not drawn (no height, no gap)");
check(/min-width:\s*44px;[\s\S]*?min-height:\s*44px/.test(css) && /\.frame-thumb-row\s*\{[^}]*min-height:\s*44px/.test(css), "the row's buttons are 44 px targets");
check(!/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/.test(css), "thumb-row.css holds no raw colour");
const shell = read("src/components/duel/PhoneShell.tsx");
check(/const thumbRowOn = Boolean\(frame && type && hasThumbRow\(type\)\);/.test(shell) && /\{thumbRowOn \? <ThumbRowHost setNode=\{setThumbHost\} \/> : null\}/.test(shell), "GameLayout draws the row only for a game in the table");
check(/<ThumbRowContext\.Provider value=\{thumbRowOn \? thumbHost : null\}>/.test(shell), "GameLayout gives games the row through the context");

if (failures.length) {
  for (const f of failures.slice(0, 40)) console.log(`  - ${f}`);
  console.log(`FAIL: thumb-row-check: ${failures.length} of ${failures.length + passes}`);
  process.exit(1);
}
console.log(`PASS: thumb-row-check: a line for every active game matching its stage's buttons, the row empty and undrawn until a game moves buttons in, drawn only for the table's games (${passes} assertions)`);
process.exit(0);
