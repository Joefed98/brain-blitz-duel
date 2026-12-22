import { useLogicCounter } from "./useLogicCounter";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

import { useStageState } from "@/lib/duel/stageState";
import {
  countTentSolutions,
  decodeTents,
  encodeTents,
  encodeTentsCamp,
  lineCounts,
  tentsHeightOf,
  tentsLayoutValid,
  tentsLit,
  tentsOpenGround,
  orthNeighbours,
  tentsTouch,
} from "@/lib/duel/tents";
import { TENTS_TIME_MS, type TentsPuzzleData } from "@/lib/duel/types";
import { playCorrect } from "@/lib/sound";

import { useSolveFx } from "./logicFx";
import { soundCue } from "@/lib/fx/soundCues";
import { gameFx } from "@/lib/fx/kit";
import { useGameKeys } from "@/lib/desktop";
import { LogicReveal, extraCount, tallySets } from "./logic2Reveal";
import { useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { prefersReducedMotion } from "@/lib/motion";
import "@/polish-logic/tents-redesign.css";
import { HudPills } from "@/components/puzzles/HudPills";
import "@/polish-layout/polish-nov3-logic.css";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

/** Clean flat trees; pine or round is picked from the cell position (cosmetic only). */
export function TreeIcon({ cell }: { cell: number }) {
  const pine = ((cell * 7 + (cell >> 3)) % 3) !== 0;
  return (
    <svg viewBox="0 0 20 20" className="h-[70%] w-[70%]" aria-hidden="true">
      <ellipse cx="10" cy="18.4" rx="5" ry="1.2" fill="var(--guest-ink)" opacity="0.45" />
      <rect x="8.8" y="13.6" width="2.4" height="4.8" rx="0.8" fill="var(--trunk)" />
      {pine ? (
        <>
          <path d="M10 1.6 16 9.2h-2.6L17.2 14H2.8l3.8-4.8H4z" fill="var(--pine)" />
          <path d="M10 1.6 4 9.2h2.6L2.8 14H10z" fill="var(--pine-dark)" />
        </>
      ) : (
        <>
          <circle cx="10" cy="8.4" r="6.2" fill="var(--leaf)" />
          <path d="M10 2.2a6.2 6.2 0 0 0 0 12.4z" fill="var(--pine)" />
        </>
      )}
    </svg>
  );
}

/** Striped canvas tent in gold (or the reveal colour), with a lantern at the door. */
export function TentIcon({ colour = "var(--primary)" }: { colour?: string | undefined }) {
  return (
    <svg viewBox="0 0 20 20" className="logic-tent h-[74%] w-[74%]" aria-hidden="true">
      <ellipse cx="10" cy="17.6" rx="8" ry="1.2" fill="var(--guest-ink)" opacity="0.45" />
      <polygon points="10,2.6 18.4,17 1.6,17" fill={colour} />
      {/* Canvas stripes, darker panels between lighter ones. */}
      <path d="M10 2.6 5.6 17h-1.8ZM10 2.6 14.4 17h1.8Z" fill="var(--guest-ink)" opacity="0.18" />
      <path d="M10 2.6 1.6 17h1.4Z" fill="#FFFFFF" opacity="0.3" />
      <path d="M10 2.6 7.2 17M10 2.6 12.8 17" stroke="var(--guest-ink)" strokeOpacity="0.28" strokeWidth="1.1" />
      <polygon points="10,8.4 12.4,17 7.6,17" fill="var(--guest-ink)" opacity="0.72" />
      <circle className="logic-lantern" cx="10" cy="14.6" r="1.4" fill="#FFD66B" />
      <path d="M1.2 17.2h17.6" stroke="var(--guest-ink)" strokeOpacity="0.45" strokeWidth="0.8" />
      <path d="M10 2.6V1" stroke="var(--sign-ink)" strokeWidth="0.9" strokeLinecap="round" />
      <path d="M10 1.1 12.2 1.8 10 2.4Z" fill="#E5533D" />
    </svg>
  );
}

/** A small grass tuft for cells marked "no tent". */
function TuftIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-[36%] w-[36%]" aria-hidden="true">
      <path d="M4 16c1-4 2-6 3-8M8 16c0-5 1-8 2-11M12 16c0-4 0-6-1-9M15 16c-1-3-1-5 1-7" fill="none" stroke="var(--tuft)" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

type Mark = 0 | 1 | 2;

/** The angle (deg) from a cell to an orthogonal neighbour: 0 right, 90 down, 180 left, 270 up. */
function dirTo(from: number, to: number, size: number): number {
  if (to === from + 1) return 0;
  if (to === from + size) return 90;
  if (to === from - 1) return 180;
  return 270;
}

/**
 * Each tent paired with a different tree beside it (display only: the faint line of the Logic overhaul's tent effect):
 * a maximum matching (Kuhn's), so a tent shows a line only when a tree is free for it.
 */
export function tentTreePairs(tents: readonly number[], trees: ReadonlySet<number>, size: number, height: number): Map<number, number> {
  const treeOf = new Map<number, number>();
  const tentOf = new Map<number, number>();
  const options = new Map(tents.map((t) => [t, orthNeighbours(t, size, height).filter((n) => trees.has(n))]));
  const tryTent = (tent: number, seen: Set<number>): boolean => {
    for (const tree of options.get(tent) ?? []) {
      if (seen.has(tree)) continue;
      seen.add(tree);
      const holder = tentOf.get(tree);
      if (holder === undefined || tryTent(holder, seen)) {
        tentOf.set(tree, tent);
        treeOf.set(tent, tree);
        return true;
      }
    }
    return false;
  };
  for (const tent of tents) tryTent(tent, new Set());
  return treeOf;
}

/*
 * The campsite (the Logic redesign, Joe, 14 Dec 2026; the logic gallery's round 2, signed off in round 3; display only).
 * A mown, striped field; pines for the trees; canvas tents with guy lines; wooden signposts for the counts, gold when
 * met ("?" where a count is hidden). The grass mark is a mown patch with a tuft. Every piece is an SVG drawn inside its
 * own square (viewBox 0 0 100 100, one square), so no hit area moves; the colours are the board's own art, set as
 * --camp-* variables in src/polish-logic/tents-redesign.css.
 */

/** A pine: three tiers, lit from the left, with its trunk and a shadow on the grass. */
function Pine() {
  return (
    <svg viewBox="0 0 100 100" className="logic2-piece logic2-tree camp-piece" aria-hidden="true">
      <ellipse cx="56" cy="86" rx="30" ry="8" fill="var(--camp-shade)" />
      <rect x="45" y="68" width="10" height="18" fill="var(--camp-trunk)" />
      <path d="M50 36 84 74H16Z" fill="var(--camp-pine-1)" />
      <path d="M50 22 77 54H23Z" fill="var(--camp-pine-2)" />
      <path d="M50 8 69 36H31Z" fill="var(--camp-pine-3)" />
      <path d="M50 8 31 36H50ZM50 22 23 54H50ZM50 36 16 74H50Z" fill="var(--camp-pine-lit)" opacity="0.55" />
    </svg>
  );
}

/** A canvas tent with guy lines and pegs; its door is the lantern, lit on the win (and in a solved reveal). */
function Tent({ ghost = false }: { ghost?: boolean }) {
  if (ghost)
    return (
      <svg viewBox="0 0 100 100" className="logic2-piece logic2-tent logic2-ghost camp-piece camp-ghost" aria-hidden="true">
        <path d="M14 80 50 20 86 80Z" fill="var(--camp-ghost)" stroke="var(--jz-loss)" strokeWidth="5" strokeDasharray="12 9" strokeLinejoin="round" />
      </svg>
    );
  return (
    <svg viewBox="0 0 100 100" className="logic-tent logic2-piece logic2-tent camp-piece" aria-hidden="true">
      <g className="camp-glow">
        <circle cx="50" cy="66" r="48" fill="var(--camp-lamp)" opacity="0.22" />
        <circle cx="50" cy="66" r="48" fill="none" stroke="var(--camp-lamp)" strokeWidth="3.5" opacity="0.7" />
      </g>
      <path d="M50 20 4 86M50 20 96 86" stroke="var(--camp-rope)" strokeWidth="2.4" opacity="0.8" />
      <rect x="2" y="84" width="4" height="5" fill="var(--camp-trunk)" />
      <rect x="94" y="84" width="4" height="5" fill="var(--camp-trunk)" />
      <ellipse cx="50" cy="81" rx="40" ry="7" fill="var(--camp-shade)" />
      <path d="M14 80 50 20 86 80Z" fill="var(--camp-canvas)" />
      <path d="M14 80 50 20 50 80Z" fill="var(--camp-canvas-lit)" />
      <path className="camp-door" d="M38 80 50 46 62 80Z" />
      <path d="M50 14V21" stroke="var(--camp-trunk)" strokeWidth="4.5" />
    </svg>
  );
}

/** The "no tent here" mark: a mown patch with a tuft. */
function GrassMark() {
  return (
    <svg viewBox="0 0 100 100" className="logic2-piece logic2-tuft camp-piece" aria-hidden="true">
      <ellipse cx="50" cy="60" rx="30" ry="18" fill="var(--camp-mown)" opacity="0.55" />
      <path
        d="M38 66Q36 48 30 38M50 66Q50 44 52 30M62 66Q64 50 71 40"
        stroke="var(--camp-tuft)"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

/** The board's own finish (useBoardFinish): the win's dusk and lanterns, the loss's rings and missing-tent outlines. */
export interface CampFinish {
  kind: "win" | "loss";
  reduced: boolean;
  /** Loss: the deal's tents the player hadn't pitched (outlined). */
  missing?: ReadonlySet<number>;
  /** Loss: the player's tents that aren't in the deal's layout (ringed). */
  wrong?: ReadonlySet<number>;
}

/** When each tent's lantern lights on the win (ms after the finish starts): after the dusk, one after another. */
export function lanternAt(index: number, tents: number): number {
  return Math.round(350 + (tents > 1 ? index * Math.min(70, 460 / (tents - 1)) : 0));
}

export function Board({
  size,
  height = size,
  trees,
  rowCounts,
  colCounts,
  marks,
  tentColour,
  onTap,
  flash,
  countSize = 18,
  gap = 2,
  pitched,
  dimDone = true,
  lit = false,
  wrongTents,
  missedTents,
  finish,
  gates,
  hedges,
  cutOff,
  showGround = false,
}: {
  size: number;
  /** Rows (the depth revision's 8 × 9 field); `size` when square. */
  height?: number;
  trees: readonly number[];
  rowCounts: readonly number[];
  colCounts: readonly number[];
  marks: readonly Mark[];
  tentColour?: ((cell: number) => string) | undefined;
  onTap?: ((cell: number) => void) | undefined;
  flash?: number | null;
  countSize?: number;
  gap?: number;
  /** The cell where a tent was just pitched (it pops up). */
  pitched?: number | null;
  /** Live play turns a sign gold once its line is complete; the reveal keeps every sign wooden. */
  dimDone?: boolean;
  /** The solve: lanterns light in every tent. */
  lit?: boolean;
  /** Reveal: tents that are not in the solution (a red ring). */
  wrongTents?: ReadonlySet<number> | undefined;
  /** Reveal: the solution's tents the player didn't pitch (a dashed outline). */
  missedTents?: ReadonlySet<number> | undefined;
  /** Live play: the board's own win or loss, held until the screen goes. */
  finish?: CampFinish | null;
  /** tentsRev 1: the gates and hedges; each tent's lantern then shows whether it has a way to a gate. */
  gates?: TentsPuzzleData["gates"];
  hedges?: TentsPuzzleData["hedges"];
  /** Tents the last tap shut in: their lanterns flash before they go dark. */
  cutOff?: ReadonlySet<number> | undefined;
  /** Reveal: mark the ground a gate reaches. */
  showGround?: boolean;
}) {
  const treeSet = new Set(trees);
  const tents = marks.flatMap((mark, cell) => (mark === 1 ? [cell] : []));
  const { rows, cols } = lineCounts(tents, size, height);
  // The Logic overhaul (15 Nov 2026): a tent with no tree beside it gets a red ring (live play only); the redesign
  // (14 Dec 2026) rings a tent touching another tent the same way.
  const lonely = new Set(onTap ? tents.filter((cell) => !orthNeighbours(cell, size, height).some((n) => treeSet.has(n))) : []);
  const touching = new Set(onTap ? tents.filter((cell) => tents.some((other) => tentsTouch(cell, other, size))) : []);
  // Live play: a faint line joins each tent to the tree it is paired with (one tree each, a matching found afresh).
  const pairOf = onTap || finish ? tentTreePairs(tents, treeSet, size, height) : new Map<number, number>();
  const pairDir = new Map<number, number>();
  for (const [tent, tree] of pairOf) {
    pairDir.set(tent, dirTo(tent, tree, size));
    pairDir.set(tree, dirTo(tree, tent, size));
  }
  const wrong = finish?.wrong ?? wrongTents;
  const missed = finish?.missing ?? missedTents;
  const lanterns = lit || finish?.kind === "win";
  const camp = { size, height, trees, rowCounts, colCounts, gates, hedges };
  const reached = gates?.length ? tentsLit(camp, tents) : null;
  const ground = gates?.length && showGround ? tentsOpenGround(camp, tents) : null;
  // The signposts' size follows the sign column (today's countSize): 26 px tall and 17 px figures at most, 11 px least.
  const signH = Math.round(Math.max(14, Math.min(26, countSize * 0.86)));
  const signFont = Math.round(Math.max(11, Math.min(17, countSize * 0.6)));
  const field = { gridColumn: "2 / -1", gridRow: `2 / ${height + 2}` };
  return (
    <div
      className="logic-camp logic2-camp grid w-full"
      data-logic2="tents"
      data-camp=""
      data-camp-finish={finish?.kind}
      data-camp-reduced={finish?.reduced ? "" : undefined}
      data-camp-lit={lanterns ? "" : undefined}
      style={
        {
          gridTemplateColumns: `${countSize}px repeat(${size}, minmax(0, 1fr))`,
          gap,
          "--camp-sign-h": `${signH}px`,
          "--camp-sign-font": `${signFont}px`,
        } as CSSProperties
      }
    >
      {/* The field's earth edge and mown lines (behind the squares), and the win's dusk over it (above the trees and grass,
          under the tents). Placed by grid lines, positioned out of the flow, so no square moves. */}
      <span aria-hidden="true" className="camp-field" style={field} />
      <span aria-hidden="true" className="camp-dusk" style={field} />
      <span />
      {colCounts.map((count, c) => (
        <span
          key={`c${c}`}
          className="camp-sign logic-sign logic2-sign"
          data-sign={`c${c}`}
          data-sign-col=""
          data-hidden={count < 0 ? "" : undefined}
          data-met={dimDone && count >= 0 && cols[c] === count ? "" : undefined}
        >
          {count < 0 ? "?" : count}
        </span>
      ))}
      {Array.from({ length: height }, (_, r) => [
        <span
          key={`r${r}`}
          className="camp-sign logic-sign logic2-sign"
          data-sign={`r${r}`}
          data-sign-row=""
          data-hidden={(rowCounts[r] ?? -1) < 0 ? "" : undefined}
          data-met={dimDone && (rowCounts[r] ?? -1) >= 0 && rows[r] === rowCounts[r] ? "" : undefined}
        >
          {(rowCounts[r] ?? -1) < 0 ? "?" : rowCounts[r]}
        </span>,
        ...Array.from({ length: size }, (_, c) => {
          const cell = r * size + c;
          const tree = treeSet.has(cell);
          const mark = marks[cell] ?? 0;
          const tentIndex = mark === 1 ? tents.indexOf(cell) : 0;
          const ghost = Boolean(missed?.has(cell) && mark !== 1 && !tree);
          return (
            <button
              key={cell}
              type="button"
              disabled={!onTap || tree}
              onClick={onTap && !tree ? () => onTap(cell) : undefined}
              style={
                {
                  "--logic-i": tentIndex,
                  ...(lanterns && mark === 1 ? { "--camp-lantern-at": `${lanternAt(tentIndex, tents.length)}ms` } : {}),
                } as CSSProperties
              }
              className={`flex aspect-square items-center justify-center rounded-md camp-cell logic-camp-cell logic2-cell ${flash === cell ? "animate-shake" : ""} ${pitched === cell && mark === 1 ? "logic-tent-pitch" : ""}`}
              data-tent-cell={cell}
              data-stripe={r % 2 ? "b" : "a"}
              data-lantern={reached && mark === 1 ? (reached.has(cell) ? "lit" : "dark") : undefined}
              data-ground={ground?.has(cell) ? "" : undefined}
              data-lonely={lonely.has(cell) ? "" : undefined}
              data-touching={touching.has(cell) ? "" : undefined}
              data-missed={ghost ? "" : undefined}
              data-wrong={wrong?.has(cell) || (tentColour && mark === 1 && tentColour(cell) === "var(--destructive)") ? "" : undefined}
              aria-label={
                tree
                  ? "Tree"
                  : mark === 1
                    ? lonely.has(cell)
                      ? "Tent with no tree beside it"
                      : touching.has(cell)
                        ? "Tent touching another tent"
                        : reached
                          ? reached.has(cell)
                            ? "Tent, lantern lit"
                            : "Tent, lantern dark: no way to a gate"
                          : "Tent"
                    : mark === 2
                      ? "Grass"
                      : "Empty"
              }
            >
              {pairDir.has(cell) ? <span aria-hidden="true" className="logic2-pair-line" style={{ "--logic2-pair": `${pairDir.get(cell)}deg` } as CSSProperties} /> : null}
              {tree ? <Pine /> : mark === 1 ? <Tent /> : ghost ? <Tent ghost /> : mark === 2 ? <GrassMark /> : null}
              {reached && mark === 1 ? <CampLantern lit={reached.has(cell)} flash={cutOff?.has(cell) ?? false} /> : null}
              {ground?.has(cell) ? <span aria-hidden="true" style={{ position: "absolute", inset: "36%", borderRadius: "50%", background: "var(--camp-lamp)", opacity: 0.6 }} /> : null}
              {gates?.filter((g) => g.cell === cell).map((g) => <CampEdge key={g.side} side={g.side} kind="gate" />)}
              {hedges?.filter(([a]) => a === cell).map(([a, b]) => <CampEdge key={b} side={b === a + 1 ? "e" : "s"} kind="hedge" />)}
            </button>
          );
        }),
      ])}
    </div>
  );
}

/** tentsRev 1: a tent's lantern, lit while the tent has a way to a gate (a brief flash when a tap shuts it in). */
function CampLantern({ lit, flash }: { lit: boolean; flash: boolean }) {
  return (
    <span aria-hidden="true" className={flash && !lit ? "animate-pulse" : undefined} style={{ position: "absolute", right: "6%", top: "6%", width: "26%", height: "26%", pointerEvents: "none" }}>
      <svg viewBox="0 0 20 20" width="100%" height="100%">
        <circle cx="10" cy="10" r="7" fill={lit || flash ? "var(--camp-lamp)" : "var(--camp-trunk)"} stroke="var(--camp-trunk)" strokeWidth="3" />
      </svg>
    </span>
  );
}

/** tentsRev 1: a gate (two posts and a bar) or a hedge, on one side of its square. */
function CampEdge({ side, kind }: { side: "n" | "e" | "s" | "w"; kind: "gate" | "hedge" }) {
  const flat = side === "n" || side === "s";
  const place = side === "n" ? { top: -3 } : side === "s" ? { bottom: -3 } : side === "w" ? { left: -3 } : { right: -3 };
  const colour = kind === "gate" ? "var(--camp-lamp)" : "var(--camp-pine-1)";
  return (
    <span
      role="img"
      aria-label={kind === "gate" ? "Gate" : "Hedge"}
      data-camp-edge={kind}
      style={{ position: "absolute", zIndex: 3, pointerEvents: "none", borderRadius: 2, background: colour, border: "1px solid var(--camp-trunk)", ...place, ...(flat ? { left: "12%", right: "12%", height: 6 } : { top: "12%", bottom: "12%", width: 6 }) }}
    />
  );
}

function IntroExample() {
  const marks: Mark[] = new Array(64).fill(0);
  for (const cell of [0, 2, 4, 6, 49, 51, 53, 55]) marks[cell] = 1;
  return (
    <div style={{ width: 190 }}>
      <Board
        size={8}
        trees={[8, 10, 12, 14, 41, 43, 45, 47]}
        rowCounts={[4, 0, 0, 0, -1, 0, 4, 0]}
        colCounts={[1, 1, -1, 1, 1, 1, 1, 1]}
        marks={marks}
        countSize={12}
        gap={1}
      />
    </div>
  );
}

/** The deal's layout, worked out on the phone from the public half (display only: the loss and the review frames). */
function solveCamp(board: TentsPuzzleData): number[] | null {
  let found: number[] | null = null;
  countTentSolutions(board, 1, (tents) => {
    found = tents;
  });
  return found;
}

/** tentsRev 1: how long a lantern flashes when a tap shuts its tent in. */
const CUT_OFF_FLASH_MS = 900;

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const data: TentsPuzzleData | null = puzzle.type === "tents" ? puzzle : null;
  const size = data?.size ?? 7;
  const height = data ? tentsHeightOf(data) : size;
  const [marks, setMarks] = useStageState<Mark[]>(stateKey ?? "tents", "tentsMarks", () =>
    new Array(size * height).fill(0),
  );
  const [finish, setFinish] = useState<CampFinish | null>(null);
  /** The mockup pass: the finish's banner, portalled into the frame's region over the field (above the frame's own finish layer). */
  const [banner, setBanner] = useState<{ host: HTMLElement; left: number; top: number; width: number; height: number } | null>(null);
  const submitted = useRef(false);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const fxQueue = useRef<{ cell: number; next: Mark; touching: number[]; metNow: string[]; lonely: boolean } | null>(null);
  // Effects for the last tap, once the board shows it (the kit animates the pieces only; nothing waits on it).
  useEffect(() => {
    const fx = fxQueue.current;
    fxQueue.current = null;
    const root = boardRef.current;
    if (!fx || !root) return;
    const cellEl = (c: number) => root.querySelector<HTMLElement>(`[data-tent-cell="${c}"]`);
    // Each tap's own small effect: a tent pitched or a grass patch drops in; a cleared square gives a small press.
    if (fx.next === 1) gameFx("drop", cellEl(fx.cell)?.querySelector(".logic2-tent"), { silent: true });
    else if (fx.next === 2) gameFx("drop", cellEl(fx.cell)?.querySelector(".logic2-tuft"), { silent: true });
    else gameFx("tap", cellEl(fx.cell), { silent: true });
    // A mistake: a small shake on the tents at fault (the kit's "wrong": a dim flicker under reduced motion).
    if (fx.touching.length) {
      soundCue("tents.touch");
      for (const c of [fx.cell, ...fx.touching]) gameFx("wrong", cellEl(c)?.querySelector(".logic2-tent"), { silent: true, noHaptic: true });
    } else if (fx.lonely) {
      soundCue("tents.lonely");
      gameFx("wrong", cellEl(fx.cell)?.querySelector(".logic2-tent"), { silent: true, noHaptic: true });
    }
    if (fx.metNow.length) {
      soundCue("tents.signMet");
      for (const id of fx.metNow) gameFx("tap", root.querySelector(`[data-sign="${id}"]`), { silent: true });
    }
  }, [marks]);

  const tents = marks.flatMap((mark, cell) => (mark === 1 ? [cell] : []));
  const campRev = (data?.tentsRev ?? 0) >= 1;
  // tentsRev 1 sends the grass too, so the server can tell a tent turned to grass from one undone.
  const encoded = campRev ? encodeTentsCamp(tents, marks.flatMap((mark, cell) => (mark === 2 ? [cell] : []))) : encodeTents(tents);
  const [cutOff, setCutOff] = useState<ReadonlySet<number>>(new Set());
  useEffect(() => {
    if (!cutOff.size) return;
    const timer = setTimeout(() => setCutOff(new Set()), CUT_OFF_FLASH_MS);
    return () => clearTimeout(timer);
  }, [cutOff]);
  const solving = useSolveFx("tents", Boolean(data && tentsLayoutValid(data, tents)));
  const inFrame = useInFrame();
  useLogicCounter(`Tents ${tents.length}/${data?.trees.length ?? 0}`);
  /** The boards before each change, for Undo (a Reset is one change, so it can be undone). */
  const [history, setHistory] = useState<Mark[][]>([]);
  const actions = useRef<{ undo: () => void; reset: () => void }>({ undo: () => {}, reset: () => {} });
  // Desktop keys: Z or Backspace = Undo, R = Reset (as Island Link's).
  useGameKeys((kind, key, event) => {
    const used = key === "z" || key === "Backspace" || key === "r";
    if (!used || kind !== "down" || event.repeat) return used;
    if (key === "r") actions.current.reset();
    else actions.current.undo();
    return true;
  });

  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  useEffect(() => {
    if (!data || locked || submitted.current) return;
    if (!tentsLayoutValid(data, tents)) return;
    submitted.current = true;
    playCorrect();
    onSubmit(encoded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encoded, locked]);

  // The board's own finish (the redesign, 14 Dec 2026), played on top of the frame's (the board lighting with a glow
  // round it for a win, dimming under a red edge for a loss; puzzle-frame-check holds this game to it): a win lets dusk
  // fall softly over the field and lights each tent's lantern in turn, with sparks off the tents; a loss rings the tents
  // that are wrong and outlines the missing ones (the deal's layout, worked out from the public half). It follows the
  // frame's mark on this board's arena (lib/frame/boardFinish.ts sets data-board-finished), so the frame's own finish
  // still plays. Both hold until the screen goes.
  const finishRef = useRef({ data, tents, size, height });
  finishRef.current = { data, tents, size, height };
  useEffect(() => {
    const arena = arenaRef.current;
    if (!arena || typeof MutationObserver === "undefined") return;
    const play = () => {
      const kind = arena.getAttribute("data-board-finished");
      const root = boardRef.current;
      const { data: deal, tents: mine, size: w, height: h } = finishRef.current;
      if (!root || !deal || (kind !== "win" && kind !== "loss")) return;
      const reduced = prefersReducedMotion();
      const host = arena.closest<HTMLElement>("[data-game-region]");
      const field = root.querySelector<HTMLElement>(".camp-dusk");
      if (host && field) {
        const h = host.getBoundingClientRect();
        const f = field.getBoundingClientRect();
        setBanner({ host, left: f.left - h.left, top: f.top - h.top, width: f.width, height: f.height });
      }
      if (kind === "win") {
        setFinish({ kind: "win", reduced });
        if (!reduced) {
          const pitchedTents = [...root.querySelectorAll<HTMLElement>("[data-tent-cell] > .logic2-tent:not(.camp-ghost)")];
          pitchedTents.forEach((el, i) => gameFx("combo", el, { silent: true, count: 3, delayMs: lanternAt(i, pitchedTents.length) }));
        }
        return;
      }
      const answer = solveCamp(deal);
      const pitchedSet = new Set(mine);
      const treeCells = new Set(deal.trees);
      const wrong = answer
        ? mine.filter((t) => !answer.includes(t))
        : mine.filter((t) => mine.some((o) => tentsTouch(t, o, w)) || !orthNeighbours(t, w, h).some((n) => treeCells.has(n)));
      setFinish({ kind: "loss", reduced, wrong: new Set(wrong), missing: new Set((answer ?? []).filter((t) => !pitchedSet.has(t))) });
      soundCue("tents.campLost");
    };
    const watch = new MutationObserver(play);
    watch.observe(arena, { attributes: true, attributeFilter: ["data-board-finished"] });
    return () => watch.disconnect();
  }, []);

  // Development only (the review frames, scripts/shots/logic-redesign-shots.ts): the deal's answer on the board, worked
  // out from the public half by the shared solver, without sending it.
  useEffect(() => {
    if (!import.meta.env.DEV || !data) return;
    const w = window as unknown as { __duelzSolveForShots?: () => void };
    w.__duelzSolveForShots = () => {
      const answer = solveCamp(data);
      if (!answer) return;
      const on = new Set(answer);
      submitted.current = true;
      setMarks(Array.from({ length: size * height }, (_, c) => (on.has(c) ? 1 : 0)) as Mark[]);
    };
    return () => {
      delete w.__duelzSolveForShots;
    };
  }, [data, size, height, setMarks]);

  if (!data) return null;
  const treeCells = new Set(data.trees);
  const lonelyTents = tents.filter((cell) => !orthNeighbours(cell, size, height).some((n) => treeCells.has(n))).length;

  const tap = (cell: number) => {
    if (locked || submitted.current) return;
    const nextMark = (((marks[cell] ?? 0) + 1) % 3) as Mark;
    soundCue(nextMark === 1 ? "tents.pitch" : nextMark === 2 ? "tents.grass" : "tents.clear");
    // The effects (the effects kit): played once the board shows the change.
    const next = nextMark === 1 ? [...tents, cell] : tents.filter((t) => t !== cell);
    const touching = nextMark === 1 ? tents.filter((tent) => tentsTouch(tent, cell, size)) : [];
    const was = lineCounts(tents, size, height);
    const now = lineCounts(next, size, height);
    const metNow = [
      ...data.rowCounts.flatMap((n, r) => (n >= 0 && now.rows[r] === n && was.rows[r] !== n ? [`r${r}`] : [])),
      ...data.colCounts.flatMap((n, c) => (n >= 0 && now.cols[c] === n && was.cols[c] !== n ? [`c${c}`] : [])),
    ];
    const lonelyNow = nextMark === 1 && !orthNeighbours(cell, size, height).some((n) => treeCells.has(n));
    fxQueue.current = { cell, next: nextMark, touching, metNow, lonely: lonelyNow };
    if (campRev && nextMark === 1) {
      const before = tentsLit(data, tents);
      const after = tentsLit(data, next);
      setCutOff(new Set(tents.filter((t) => before.has(t) && !after.has(t))));
    }
    setHistory((h) => [...h.slice(-199), marks]);
    setMarks((current) => current.map((mark, index) => (index === cell ? nextMark : mark)));
  };

  const active = !locked && !submitted.current && !finish;
  const canUndo = active && history.length > 0;
  const canReset = active && marks.some((m) => m !== 0);
  const undo = () => {
    if (!canUndo) return;
    soundCue("tents.undoStep");
    gameFx("tap", document.querySelector("[data-tents-undo]"), { silent: true });
    setMarks(history[history.length - 1]!);
    setHistory((h) => h.slice(0, -1));
  };
  const reset = () => {
    if (!canReset) return;
    soundCue("tents.resetCamp");
    gameFx("tap", document.querySelector("[data-tents-reset]"), { silent: true });
    setHistory((h) => [...h.slice(-199), marks]);
    setMarks(marks.map(() => 0 as Mark));
  };
  actions.current = { undo, reset };

  return (
    <div data-logic-stage="tents" data-logic-solved={solving ? "" : undefined} data-stage-column="2" className="relative flex min-h-0 flex-1 flex-col gap-2">
      <span aria-hidden="true" className="logic-calm-glow" />
      <div ref={arenaRef} data-game-arena="logic" className="px-3">
        {inFrame ? null : (
          <p className="logic-status font-mono text-xs uppercase tracking-widest text-muted-foreground">
            tents <span className="text-primary">{tents.length}</span> / {data.trees.length}
          </p>
        )}
        <div ref={boardRef} className="logic-tents-fit logic-camp-frame" data-camp-room="" style={{ "--board-aspect": height / size } as CSSProperties}>
          <Board
            size={size}
            height={height}
            trees={data.trees}
            rowCounts={data.rowCounts}
            colCounts={data.colCounts}
            marks={marks}
            onTap={locked || finish ? undefined : tap}
            countSize={30}
            gap={1}
            lit={solving}
            finish={finish}
            gates={data.gates}
            hedges={data.hedges}
            cutOff={cutOff}
          />
        </div>
        {lonelyTents > 0 ? (
          <p className="logic2-warn" role="status" data-tents-lonely={lonelyTents}>
            {lonelyTents === 1 ? "A tent has no tree beside it" : `${lonelyTents} tents have no tree beside them`}
          </p>
        ) : null}
      </div>
      {banner && finish
        ? createPortal(
            <div
              className="camp-banner-wrap"
              data-camp-banner={finish.kind}
              data-reduced={finish.reduced ? "" : undefined}
              role="status"
              style={{ left: banner.left, top: banner.top, width: banner.width, height: banner.height }}
            >
              <span className="camp-banner">
                {finish.kind === "win" ? "Camp’s full" : "Time"}
                <small>{finish.kind === "win" ? `${tents.length} tents, every tree paired` : "missing tents outlined"}</small>
              </span>
            </div>,
            banner.host,
          )
        : null}
      {inFrame ? (
        <div data-game-controls="actions" data-tents-dock="" data-logic-dock="tents" className="ldock camp-dock shrink-0">
          <button type="button" className="camp-dock-btn ldock-btn" data-tents-undo="" disabled={!canUndo} onClick={undo}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 14L4 9l5-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M4 9h10a6 6 0 0 1 0 12h-3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
            Undo
          </button>
          <button type="button" className="camp-dock-btn ldock-btn" data-tents-reset="" disabled={!canReset} onClick={reset}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 12a8 8 0 1 1-2.34-5.66" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M20 4v5h-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Reset
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "tents") return null;
  // Tents right (the reveal's tally); the public half (no solution) counts the tents pitched.
  const height = tentsHeightOf(puzzle);
  const decoded = decodeTents(answer, puzzle.size, height);
  const treeSet = new Set(puzzle.trees);
  const mine = decoded.filter((cell) => !treeSet.has(cell));
  const trees = puzzle.trees.length;
  if (puzzle.solution?.length) {
    const of = puzzle.solution.length;
    // Right less wrong: a tent round every tree never reads as the answer.
    const t = tallySets(mine, puzzle.solution, "tents");
    return count(tentsLayoutValid(puzzle, decoded) ? of : t.right - t.wrong, of, "tents right", { one: "tent right" });
  }
  return count(new Set(mine).size, trees, "tents pitched", { one: "tent pitched" });
}

function Reveal({ puzzle, myAnswer, myCorrect, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "tents") return null;
  const height = tentsHeightOf(puzzle);
  const cells = puzzle.size * height;
  const hasSolution = Array.isArray(puzzle.solution) && puzzle.solution.length > 0;
  const solution = new Set(puzzle.solution ?? []);
  const treeSet = new Set(puzzle.trees);
  const mine = decodeTents(myAnswer ?? "", puzzle.size, height).filter((cell) => !treeSet.has(cell));
  const mineSet = new Set(mine);
  const marksOf = (set: ReadonlySet<number>) => Array.from({ length: cells }, (_, cell) => (set.has(cell) ? 1 : 0)) as Mark[];
  const wrong = new Set(hasSolution ? mine.filter((cell) => !solution.has(cell)) : []);
  const missed = new Set(hasSolution ? [...solution].filter((cell) => !mineSet.has(cell)) : []);
  const board = (marks: Mark[], compare: boolean) => (
    <div className="logic-camp-frame logic2-reveal-camp">
      <Board
        size={puzzle.size}
        height={height}
        trees={puzzle.trees}
        rowCounts={puzzle.rowCounts}
        colCounts={puzzle.colCounts}
        marks={marks}
        countSize={22}
        gap={1}
        wrongTents={compare ? wrong : undefined}
        missedTents={compare ? missed : undefined}
        lit={myCorrect}
        gates={puzzle.gates}
        hedges={puzzle.hedges}
        showGround={!compare}
      />
    </div>
  );
  const mistakes = extraCount(myExtra, "mistakes");
  const { rows, cols } = lineCounts(mine, puzzle.size, height);
  const signsMet = puzzle.rowCounts.filter((n, r) => n >= 0 && rows[r] === n).length + puzzle.colCounts.filter((n, c) => n >= 0 && cols[c] === n).length;
  const signs = puzzle.rowCounts.filter((n) => n >= 0).length + puzzle.colCounts.filter((n) => n >= 0).length;
  return (
    <LogicReveal
      game="tents"
      solved={myCorrect}
      hasSolution={hasSolution}
      yours={board(marksOf(mineSet), true)}
      solution={board(marksOf(solution), false)}
      tally={tallySets(mine, solution, "tents")}
      facts={[
        ...(myCorrect ? [] : [{ label: "Signs met", value: `${signsMet} of ${signs}` }]),
        ...(mistakes !== null ? [{ label: "Mistakes", value: String(mistakes) }] : []),
      ]}
    />
  );
}

export const tentsPuzzle: PuzzleDefinition = {
  key: "tents",
  name: gameDisplayName("tents"),
  category: "logic",
  timeLimitMs: TENTS_TIME_MS,
  revealMs: 8_000,
  generate: () =>
    ({
      type: "tents",
      size: 8,
      trees: [],
      rowCounts: new Array(8).fill(0),
      colCounts: new Array(8).fill(0),
    }) satisfies TentsPuzzleData,
  check: (answer, puzzle) =>
    puzzle.type === "tents" && tentsLayoutValid(puzzle, decodeTents(answer, puzzle.size, tentsHeightOf(puzzle))),
  revealHeading: "The solution",
  IntroExample,
  Stage,
  Reveal,
  achieved,
};
