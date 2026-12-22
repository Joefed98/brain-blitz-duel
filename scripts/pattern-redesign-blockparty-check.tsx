/**
 * pattern-redesign-blockparty-check (the Pattern redesign, 14 Dec 2026; Joe's signed-off gallery, draft PR #720, round
 * 4): Tessellate's redesign is presentation only. It proves:
 *
 * 1. No stamp: Tessellate has no entry in PATTERN_DEC14_STAMPS, and today's live deals are unchanged by the layer
 *    (dealPatternDec14 returns every live deal as it is), so every round deals, grades and replays as before.
 * 2. The finishes' plans: the win brings at most the last three pieces down in turn, then the sweep; the loss lights
 *    exactly the free squares no piece covers.
 * 3. The stage (happy-dom, inside the puzzle frame's host with no slot): the one big figure, moves against par (the
 *    tray's pieces), stands between Undo and Reset as the slot's twin; a legal drop counts one, Undo gives it back, an
 *    illegal drop and Reset count nothing; the answer sent is unchanged by any of it.
 * 4. The finishes on the stage (the handlers the frame plays): the win re-drops the last pieces placed (each a
 *    CSS fall on its own group, bp-finish-fall, in turn), flashes each one's squares, sweeps the board, plays blockparty.lockIn per piece and
 *    blockparty.finish with the kit's silent win, and returns its length; the loss lights the gaps, greys the shelf,
 *    plays blockparty.gapsLeft and returns its length; reduced motion returns the short fade.
 * 5. The look's rules: the board's frame and shelf scoped to the live stage, the loss glow ending visible with a
 *    reduced-motion rule, and the new sound slots in the manifest and docs/sound-cues/pattern.md.
 *
 *   bun scripts/pattern-redesign-blockparty-check.tsx
 */
import { readFileSync } from "node:fs";

import { dealPatternDec14, PATTERN_DEC14_STAMPS } from "../src/lib/duel/patternDec14";
import { blockGeometry, absoluteCells, orientationOffsets } from "../src/lib/duel/blockParty";
import { SOUND_MANIFEST } from "../src/lib/fx/manifest";
import { BOARD_FINISH_REDUCED_MS } from "../src/lib/frame/puzzleFrame";
import type { PuzzleData } from "../src/lib/duel/types";
import { roomPuzzle } from "./puzzle-fairness/run";
import { pinPrePatternDec22 } from "../src/lib/duel/patternDec22";

// blockRev 5 (22 Dec 2026) deals studs and sockets; this check pins the stamps before it (tessellate-joins-check proves the new one).
pinPrePatternDec22(true);

type Block = Extract<PuzzleData, { type: "blockparty" }>;
const failures: string[] = [];
let passed = 0;
const check = (ok: boolean, message: string) => {
  if (ok) passed++;
  else failures.push(message);
};

/* 1. No stamp. */
const live = [9100, 9113, 9126].map((s) => roomPuzzle("blockparty", s) as Block);
check(PATTERN_DEC14_STAMPS.blockparty === undefined, "stamp: Tessellate has a redesign stamp (presentation only)");
for (const p of live) check(JSON.stringify(dealPatternDec14(p)) === JSON.stringify(p), "stamp: the redesign layer changed a live deal");

/* 2. The plans. */
const { blockWinPlan, blockGaps, BP_FINISH_DROPS, BP_FINISH_SWEEP_MS, BP_FINISH_LOSS_MS, BP_FINISH_FALL_MS, BP_FINISH_STAGGER_MS } = await import("../src/components/puzzles/BlockPartyPuzzle");
{
  const empty = blockWinPlan(0);
  check(empty.landAt.length === 0 && empty.sweepAt === 0 && empty.total === BP_FINISH_SWEEP_MS, "plan: an empty win isn't the sweep alone");
  for (const count of [1, 2, 3, 9]) {
    const plan = blockWinPlan(count);
    const m = Math.min(BP_FINISH_DROPS, count);
    check(plan.landAt.length === m, `plan: ${plan.landAt.length} drops for ${count} pieces`);
    check(plan.landAt.every((t, k) => t === k * BP_FINISH_STAGGER_MS + BP_FINISH_FALL_MS), "plan: drops not in turn");
    check(plan.sweepAt === plan.landAt[m - 1] && plan.total === plan.sweepAt + BP_FINISH_SWEEP_MS, "plan: the sweep doesn't follow the last drop");
    check(plan.total <= 1000, `plan: the win runs ${plan.total} ms`);
  }
  check(BP_FINISH_LOSS_MS <= 1000, "plan: the loss runs over a second");
  const p = live[0]!;
  const geo = blockGeometry(p);
  const sol = p.solution ?? [];
  check(blockGaps(geo.cells, p.blockers, sol).length === 0, "gaps: a solved board has gaps");
  const part = sol.slice(0, 3);
  const gaps = blockGaps(geo.cells, p.blockers, part);
  const covered = part.reduce((s, x) => s + x.cells.length, 0);
  check(gaps.length === geo.free - covered, `gaps: ${gaps.length}, want ${geo.free - covered}`);
  check(gaps.every((c) => !p.blockers.includes(c) && !part.some((x) => x.cells.includes(c))), "gaps: a peg or covered square lit");
}

/* 3–4. The stage. */
{
  const { Window } = await import("happy-dom");
  const win = new Window({ url: "http://localhost/", width: 390, height: 844 });
  const g = globalThis as Record<string, unknown>;
  for (const key of ["window", "document", "navigator", "Node", "Element", "HTMLElement", "SVGElement", "Text", "Event", "CustomEvent", "PointerEvent", "MouseEvent", "getComputedStyle", "MutationObserver", "ResizeObserver", "requestAnimationFrame", "cancelAnimationFrame", "IS_REACT_ACT_ENVIRONMENT"]) {
    const value = (win as unknown as Record<string, unknown>)[key];
    g[key] = typeof value === "function" && /^[a-z]/.test(key) && key !== "window" ? (value as (...a: unknown[]) => unknown).bind(win) : key === "window" ? win : value;
  }
  g["ResizeObserver"] = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  g["IS_REACT_ACT_ENVIRONMENT"] = true;
  const matchMedia = (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  Object.defineProperty(win, "matchMedia", { configurable: true, writable: true, value: matchMedia });

  const BOARD = 350;
  const proto = (win as unknown as { HTMLElement: { prototype: object } }).HTMLElement.prototype;
  const isBoard = (el: Element) => el.classList?.contains("bp-board");
  const rectOf = (el: Element) => (isBoard(el) ? { left: 0, top: 0, right: BOARD, bottom: BOARD, width: BOARD, height: BOARD, x: 0, y: 0 } : { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 });
  Object.defineProperty(proto, "getBoundingClientRect", { configurable: true, value(this: Element) { return { ...rectOf(this), toJSON() {} }; } });
  for (const k of ["clientWidth", "clientHeight", "offsetWidth", "offsetHeight"])
    Object.defineProperty(proto, k, { configurable: true, get(this: Element) { return isBoard(this) ? BOARD : 0; } });

  type Rec = { kind: string; silent: boolean; el: Element | null };
  const fx: Rec[] = [];
  const { setGameFxSink } = await import("../src/lib/fx/kit");
  setGameFxSink((plan) => fx.push({ kind: plan.kind, silent: plan.sound === null, el: null }));
  const elementProto = (win as unknown as { Element: { prototype: object } }).Element.prototype;
  Object.defineProperty(elementProto, "animate", {
    configurable: true,
    writable: true,
    value(this: Element) {
      const last = fx[fx.length - 1];
      if (last && last.el === null) last.el = this;
      return { cancel() {}, finish() {}, finished: Promise.resolve() };
    },
  });
  const cues: string[] = [];
  win.addEventListener("duelz-sound", (e) => cues.push(String((e as unknown as CustomEvent<{ cue: string }>).detail?.cue)));

  const React = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { act } = React;
  const { BlockPartyPuzzle } = await import("../src/components/puzzles/BlockPartyPuzzle");
  const { PuzzleFrameHost } = await import("../src/components/frame/PuzzleFrame");
  const { boardFinishHandlers } = await import("../src/lib/frame/puzzleFrame");
  const { GoalLineContext } = await import("../src/components/duel/GameFrame");

  const p = live[1]!;
  const geo = blockGeometry(p);
  const n = geo.cols;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host as unknown as Element);
  const drafts: string[] = [];
  await act(async () => {
    root.render(
      <GoalLineContext.Provider value={() => {}}>
        <PuzzleFrameHost on={false} type="blockparty">
          <BlockPartyPuzzle puzzle={p} phaseStartedAt={Date.now()} now={Date.now()} locked={false} onSubmit={() => {}} onDraftAnswer={(a) => drafts.push(a)} />
        </PuzzleFrameHost>
      </GoalLineContext.Provider>,
    );
  });
  const fire = (target: EventTarget, type: string, x: number, y: number) => {
    const Ctor = (type.startsWith("pointer") ? win.PointerEvent : win.MouseEvent) as unknown as typeof MouseEvent;
    target.dispatchEvent(new Ctor(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, pointerId: 1 } as MouseEventInit) as unknown as Event);
  };
  const figure = () => host.querySelector("[data-figure-twin]");
  const figureText = () => Array.from(figure()?.children ?? []).map((el) => el.textContent?.trim()).join(" ");
  const slot = (piece: number) => host.querySelector(`[data-bp-tray-piece="${piece}"]`) as unknown as HTMLElement | null;
  const hitCell = (piece: number) => slot(piece)?.querySelector("[data-bp-lift] > div > div") as unknown as HTMLElement | null;
  const taken = new Set<number>(p.blockers);
  const legalSpot = (piece: number) => {
    const offsets = orientationOffsets(piece, 0, false, geo.pieces);
    for (let row = 0; row < n; row++)
      for (let col = 0; col < n; col++) {
        const cells = absoluteCells(offsets, row, col, n);
        if (cells && cells.every((c) => !taken.has(c))) return { cells, row: row + offsets[0]![0], col: col + offsets[0]![1] };
      }
    return null;
  };
  const centre = (r: number, c: number) => [((c + 0.5) * BOARD) / n, ((r + 0.5) * BOARD) / n] as const;
  const START = [120, 600] as const;
  const dragTo = async (piece: number, x: number, y: number) => {
    await act(async () => fire(hitCell(piece)!, "pointerdown", START[0], START[1]));
    await act(async () => fire(win, "pointermove", START[0] + 12, START[1] - 12));
    await act(async () => fire(win, "pointermove", x, y));
    await act(async () => fire(win, "pointerup", x, y));
  };
  const par = geo.pieces.length;
  check(figure() !== null, "figure: no moves-vs-par figure where the frame has no slot");
  check(figureText() === `0 / ${par} par`, `figure: reads "${figureText()}" at the start`);
  check(figure()?.getAttribute("aria-label") === `Moves 0 of par ${par}`, "figure: no spoken label");
  check(host.querySelector("[data-bp-look]") !== null && host.querySelector("[data-bp-frame]") !== null, "look: the live round has no redesign look");

  // Two legal drops count two; the answer sent is today's encoding.
  const placedCells: number[][] = [];
  for (const piece of [0, 1]) {
    const spot = legalSpot(piece)!;
    const [x, y] = centre(spot.row, spot.col);
    await dragTo(piece, x, y);
    spot.cells.forEach((c) => taken.add(c));
    placedCells.push(spot.cells);
  }
  check(host.querySelectorAll("[data-bp-piece]").length === 2, "stage: the two drops didn't land");
  check(figureText() === `2 / ${par} par`, `figure: reads "${figureText()}" after two drops`);
  const lastDraft = drafts[drafts.length - 1] ?? "";
  check(lastDraft.split(";").filter(Boolean).length === 2 && !lastDraft.includes("!"), `answer: the draft is ${lastDraft}`);

  // An illegal drop (onto a peg) counts nothing on the figure.
  {
    const peg = p.blockers[0]!;
    const [x, y] = centre(Math.floor(peg / n), peg % n);
    await dragTo(2, x, y);
    check(figureText() === `2 / ${par} par`, `figure: an illegal drop moved it to "${figureText()}"`);
  }
  // Undo gives the last drop back; Reset counts nothing; Undo after Reset brings the board back at its count.
  const button = (id: string) => host.querySelector(`[data-testid="blockparty-${id}"]`) as unknown as HTMLElement;
  await act(async () => button("undo").click());
  check(figureText() === `1 / ${par} par`, `figure: Undo left "${figureText()}"`);
  await act(async () => button("reset").click());
  check(figureText() === `1 / ${par} par` && host.querySelectorAll("[data-bp-piece]").length === 0, `figure: Reset left "${figureText()}"`);
  await act(async () => button("undo").click());
  check(figureText() === `1 / ${par} par` && host.querySelectorAll("[data-bp-piece]").length === 1, `figure: Undo after Reset left "${figureText()}"`);

  // The finishes the frame plays.
  const handlers = boardFinishHandlers("blockparty");
  check(!!handlers?.win && !!handlers?.loss, "finish: the stage registers no win / loss");
  if (handlers?.win && handlers.loss) {
    const c = cues.length;
    const f = fx.length;
    let ms: number | void = 0;
    await act(async () => {
      ms = handlers.loss!({ kind: "loss", reduced: false, board: null });
    });
    const gaps = host.querySelector("[data-bp-gaps]")?.getAttribute("data-bp-gaps")?.split(",").map(Number) ?? [];
    const want = geo.free - placedCells[0]!.length;
    check(gaps.length === want && host.querySelectorAll(".bp-gap").length === want, `loss: ${gaps.length} gaps lit, want ${want}`);
    check(gaps.every((cell) => !p.blockers.includes(cell) && !placedCells[0]!.includes(cell)), "loss: a peg or covered square lit");
    check(host.querySelector(".block-party-tray")?.getAttribute("data-bp-finish") === "loss", "loss: the shelf isn't greyed");
    check(cues.slice(c).join() === "blockparty.gapsLeft", `loss: sounds ${cues.slice(c).join()}`);
    check(ms === 800, `loss: runs ${ms} ms`);

    // Place a second piece, then win: both come down in placing order, flash, sweep.
    const spot = legalSpot(1)!;
    const [x, y] = centre(spot.row, spot.col);
    await dragTo(1, x, y);
    const c2 = cues.length;
    await act(async () => {
      ms = handlers.win!({ kind: "win", reduced: false, board: null });
    });
    check(host.querySelector("[data-bp-gaps]") === null, "win: the loss's gaps still lit");
    const falls = Array.from(host.querySelectorAll(".bp-piece-fall")).map((el) => `${el.getAttribute("data-bp-piece")}@${(el as unknown as HTMLElement).style.animationDelay}`);
    const plan0 = blockWinPlan(2);
    check(falls.join() === `0@${plan0.landAt[0]! - BP_FINISH_FALL_MS}ms,1@${plan0.landAt[1]! - BP_FINISH_FALL_MS}ms`, `win: falls ${falls.join()}`);
    const flashes = Array.from(host.querySelectorAll("[data-bp-flash][style*='animation-delay']")).map((el) => el.getAttribute("data-bp-flash"));
    check(flashes.length === 2 && flashes[1] === spot.cells.join(","), `win: flashes ${flashes.join(" | ")}`);
    check(host.querySelector("[data-bp-sweep] .bp-sweep-band") !== null, "win: no sweep");
    const plan = blockWinPlan(2);
    check(ms === plan.total, `win: runs ${ms} ms, plan ${plan.total}`);
    await act(async () => {
      await new Promise((r) => setTimeout(r, plan.total + 40));
    });
    check(cues.slice(c2).join() === "blockparty.lockIn,blockparty.lockIn,blockparty.finish", `win: sounds ${cues.slice(c2).join()}`);
    const winFx = fx.slice(f).find((r) => r.kind === "win");
    check(!!winFx && winFx.silent && (winFx.el as Element | null)?.hasAttribute("data-bp-burst") === true, "win: no silent kit win on the board's burst point");
    let reduced: number | void = 0;
    await act(async () => {
      reduced = handlers.win!({ kind: "win", reduced: true, board: null });
    });
    check(reduced === BOARD_FINISH_REDUCED_MS, `reduced: the win runs ${reduced} ms`);
    await act(async () => {
      reduced = handlers.loss!({ kind: "loss", reduced: true, board: null });
    });
    check(reduced === BOARD_FINISH_REDUCED_MS, `reduced: the loss runs ${reduced} ms`);
  }
  await act(async () => root.unmount());
  check(boardFinishHandlers("blockparty") === null, "finish: the handlers outlive the stage");
}

/* 3b. Outside a live round (an intro demo): today's board, no frame look and no figure between Undo and Reset, so a
   recorded demo's touches land as before. */
{
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { BlockPartyPuzzle } = await import("../src/components/puzzles/BlockPartyPuzzle");
  const html = renderToStaticMarkup(<BlockPartyPuzzle puzzle={live[0]!} phaseStartedAt={0} now={0} locked={false} onSubmit={() => {}} />);
  check(!html.includes("data-bp-look") && !html.includes("data-figure-twin"), "demo: the intro's stage takes the live round's look or figure");
  check(/data-bp-frame="" class="bp-frame" style="width:[\d.]+px;height:[\d.]+px;padding:0"/.test(html), "demo: the intro's board has a rim");
}

/* 5. The look's rules. */
{
  const css = readFileSync("src/polish-pattern/blockparty.css", "utf8");
  check(/\[data-bp-look\] \.bp-frame \{[^}]*linear-gradient/.test(css), "look: no cream frame on the live board");
  check(/\[data-bp-look\]\[data-bp-look\] \.block-party-tray\.block-party-tray \{[^}]*#1b2346/.test(css), "look: the shelf isn't navy");
  check(/@keyframes bp-finish-fall \{[\s\S]*?100% \{ transform: none; \}/.test(css) && /\.bp-piece-fall \{ animation: none; \}/.test(css), "look: the win's fall doesn't end in place, or plays under reduced motion");
  check(/@keyframes bp-gap-glow \{[\s\S]*?100% \{ opacity: 1; \}/.test(css), "look: the loss glow doesn't end visible");
  check(/@media \(prefers-reduced-motion: reduce\) \{\s*\.bp-gap \{ animation: bp-gap-still/.test(css), "look: no reduced-motion rule for the loss glow");
  check(/\[data-bp-finish="loss"\] \[data-bp-tray-piece\] \{[^}]*grayscale/.test(css), "look: the shelf's pieces don't grey at a loss");
  const docs = readFileSync("docs/sound-cues/pattern.md", "utf8");
  for (const slot of ["blockparty.lockIn", "blockparty.gapsLeft", "blockparty.finish"]) {
    check(slot in SOUND_MANIFEST, `sound: ${slot} has no manifest slot`);
  }
  for (const slot of ["blockparty.lockIn", "blockparty.gapsLeft"]) check(docs.includes(`\`${slot}\``), `sound: ${slot} isn't in docs/sound-cues/pattern.md`);
  const src = readFileSync("src/components/puzzles/BlockPartyPuzzle.tsx", "utf8");
  check(/usePatternCounter\(\{ value: moves, label: "Moves", of: par, unit: "par"/.test(src), "figure: not through usePatternCounter");
  check(!/navigator\.vibrate|haptic\(/.test(src), "haptics: a new haptic call site");
}

if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`FAIL pattern-redesign-blockparty-check: ${failures.length} failed, ${passed} passed`);
  process.exit(1);
}
console.log(`PASS pattern-redesign-blockparty-check: ${passed} assertions`);
process.exit(0);
