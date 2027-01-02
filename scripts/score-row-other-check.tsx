/**
 * score-row-other-check (G5, Dec 2026; Joe's decision of 11 Dec 2026; display only; ~2 s, happy-dom): the intro's score chips
 * ADD UP to the round's total for every game. Up to four chips on one line (MAX_CHIPS stays 4); a game with more parts shows
 * its three largest by name and, as the fourth chip, "Other" with everything else (`chipsOf`), so nothing the help lists is
 * lost from the sum. Proved for every active game's Normal row (SCORE_ROW), for every Cards & Board level's own score text
 * (read at run time the same way) and on the rendered chips (the DOM's amounts and the screen reader's text).
 *
 * The one game whose parts do not add to its total is Flash (`reaction`): its text says "The total is capped at 200", so its
 * chips add to what the help lists (215) and the check proves that sentence is there, exactly as score-row-check does.
 *
 *   bun scripts/score-row-other-check.tsx
 */
import { Window } from "happy-dom";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else {
    failures.push(message);
    console.log(`  FAIL ${message}`);
  }
}

const win = new Window({ url: "https://joulz.uk/" });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "MutationObserver", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame"] as const) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !/^[A-Z]/.test(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
(globalThis as { ResizeObserver?: unknown }).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const React = await import("react");
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { ACTIVE_PUZZLE_TYPES } = await import("../src/lib/duel/registry");
const { PUZZLE_INSTRUCTIONS } = await import("../src/lib/duel/instructions");
const { scoreSentences } = await import("../src/lib/duel/scoreList");
const { roundMaxFor } = await import("../src/lib/duel/roundMax");
const { CARD_LEVEL_TEXT } = await import("../src/lib/levels/cardLevelText.data");
const { SCORE_ROW } = await import("../src/components/moments/scoreRowParts.data");
const { chipsOf, parseScoreParts, MAX_CHIPS, OTHER_LABEL, PART_LINE, NOT_A_PART } = await import("../src/components/moments/scoreRowParse");
const { ScoreChips } = await import("../src/components/moments/ScoreRow");

/** Every part line of a score text with its amount, the way the help lists them. */
const partsOf = (text: string | undefined) =>
  scoreSentences(text)
    .filter((row) => !NOT_A_PART.test(row) && PART_LINE.test(row))
    .map((row) => ({ label: row.match(PART_LINE)![1]!, amount: Number(row.match(PART_LINE)![4]) }));
const sum = (list: { amount: number }[]) => list.reduce((a, b) => a + b.amount, 0);
const CAPPED: Record<string, RegExp> = { reaction: /capped at 200/i };

function proveRow(name: string, text: string | undefined, entry: ReturnType<typeof parseScoreParts>) {
  const all = partsOf(text);
  const chips = chipsOf(entry);
  const total = entry.total;
  const capped = CAPPED[name.split(" ")[0]!];
  check(chips.length >= 1 && chips.length <= MAX_CHIPS, `${name}: ${chips.length} chips (1–${MAX_CHIPS})`);
  if (capped) {
    check(scoreSentences(text).some((r) => capped.test(r)) && sum(chips) === sum(all), `${name}: the one game whose text says its total is capped: its chips add to what the help lists (${sum(chips)} vs ${sum(all)})`);
  } else {
    check(sum(chips) === total, `${name}: the chips add to ${sum(chips)}, the total is ${total}`);
    check(sum(all) === total, `${name}: the help's parts add to ${sum(all)}, the total is ${total}`);
  }
  const others = chips.filter((c) => c.label === OTHER_LABEL);
  if (entry.more === 0) {
    check(others.length === 0 && chips === entry.parts, `${name}: a row with every part shown has no "Other" chip and is the row as it was`);
  } else {
    check(others.length === 1 && chips[chips.length - 1] === others[0] && chips.length === MAX_CHIPS, `${name}: ${entry.more + MAX_CHIPS} parts become three named chips and one "Other", last`);
    const named = chips.filter((c) => c.label !== OTHER_LABEL);
    const left = all.filter((p) => !named.some((n) => n.label === p.label));
    check(others[0]?.amount === sum(left), `${name}: "Other" ${others[0]?.amount} is the total of the parts it holds (${left.map((p) => `${p.label} ${p.amount}`).join(", ")} = ${sum(left)})`);
    // The three named chips are the three largest parts of the help.
    const threeLargest = [...all].sort((a, b) => b.amount - a.amount).slice(0, 3).map((p) => p.amount).sort((a, b) => a - b);
    check(JSON.stringify(named.map((c) => c.amount).sort((a, b) => a - b)) === JSON.stringify(threeLargest), `${name}: the named chips are the three largest parts (${named.map((c) => c.amount)} vs ${threeLargest})`);
  }
}

// 1. Every active game's Normal row.
let merged = 0;
for (const t of ACTIVE_PUZZLE_TYPES as readonly string[]) {
  const entry = SCORE_ROW[t];
  if (!entry) {
    check(false, `${t}: no score row entry`);
    continue;
  }
  if (entry.more > 0) merged++;
  proveRow(t, PUZZLE_INSTRUCTIONS[t as keyof typeof PUZZLE_INSTRUCTIONS]?.score, entry);
}
const many = (ACTIVE_PUZZLE_TYPES as readonly string[]).filter((t) => partsOf(PUZZLE_INSTRUCTIONS[t as keyof typeof PUZZLE_INSTRUCTIONS]?.score).length > MAX_CHIPS);
check(many.length >= 3 && merged === many.length, `the games with more than four parts all go through "Other" (${merged} of ${many.length}: ${many.join(", ")})`);

// 2. A level with its own score text is read at run time by the same function.
let levels = 0;
for (const [t, byLevel] of Object.entries(CARD_LEVEL_TEXT)) {
  for (const [level, text] of Object.entries(byLevel)) {
    levels++;
    proveRow(`${t} ${level}`, text.score, parseScoreParts(text.score, roundMaxFor(t as never)));
  }
}
check(levels > 0, "the Cards & Board levels were read");

// 3. The rendered chips: the amounts on screen add to the total, and a screen reader hears every chip.
const host = document.createElement("div");
document.body.appendChild(host);
const root = createRoot(host as unknown as HTMLElement);
for (const t of (ACTIVE_PUZZLE_TYPES as readonly string[]).filter((g) => (SCORE_ROW[g]?.more ?? 0) > 0)) {
  await act(async () => void root.render(React.createElement(ScoreChips, { entry: SCORE_ROW[t]! }) as never));
  const chips = [...document.querySelectorAll(".score-chip")];
  const amounts = chips.map((c) => Number(c.querySelector(".score-chip-amount")?.textContent ?? 0));
  check(chips.length === MAX_CHIPS && amounts.reduce((a, b) => a + b, 0) === SCORE_ROW[t]!.total, `${t}: the ${chips.length} chips drawn show ${amounts.join(" + ")} = ${amounts.reduce((a, b) => a + b, 0)}`);
  const last = chips[chips.length - 1]!;
  check(last.querySelector(".score-chip-label")?.textContent === OTHER_LABEL && /^Other: up to \d+$/.test(last.querySelector(".sr-only")?.textContent?.replace(/\s+/g, " ").trim() ?? ""), `${t}: the last chip is named "Other" to the eye and to a screen reader`);
}
await act(async () => void root.unmount());

console.log(`${failures.length ? "FAIL" : "PASS"} score-row-other-check: ${passes} checks passed, ${failures.length} failed (${(ACTIVE_PUZZLE_TYPES as readonly string[]).length} games, ${levels} level texts, ${merged} with an "Other" chip)`);
process.exit(failures.length ? 1 : 0);
