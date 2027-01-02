import { sameLockedBoard } from "./sameLockedBoard";
import { useLogicCounter } from "./useLogicCounter";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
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
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { LookActions, LookButton, LookStage, useLookEnd } from "./logicC/LookStage";
import { TentsBox } from "./logicC/TentsBox";
import { campWalk, type CampWalk } from "./logicC/campPaths";
import "@/polish-logic/tents-dec24.css";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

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

/** The finishes' lengths (docs/build-dec-2026/README.md): the light's walk to every tent, and the gate shutting at dusk. */
export const TENTS_WIN_MS = 4_000;
export const TENTS_LOSS_MS = 3_500;

/*
 * The campsite (signed 24 Dec 2026; display only): a grass field in a timber frame at dusk, pines and round trees, canvas
 * tents whose lanterns light their door and the grass before it, wooden plaques for the counts (dull gold once met, "?"
 * where a count is hidden), hedges and gates on the field's edges. The art is src/assets/looks-dec24/camp-*.svg, drawn
 * for a square and placed by src/polish-logic/tents-dec24.css; no hit area moves.
 */

/** A tree, pine or round by its square (cosmetic only). */
function Tree({ cell }: { cell: number }) {
  return <span aria-hidden="true" className="camp-art camp-tree" data-round={cell % 2 === 0 ? "" : undefined} />;
}

/** A canvas tent; its light is a layer of its own (out while the tent has no way to a gate). */
function Tent({ ghost = false }: { ghost?: boolean }) {
  if (ghost)
    return (
      <svg viewBox="0 0 100 100" className="camp-ghost" aria-hidden="true">
        <path d="M50 8 14 46V80H86V46Z" />
      </svg>
    );
  return (
    <span aria-hidden="true" className="camp-tent">
      <i className="camp-art camp-cloth" />
      <i className="camp-art camp-light" />
      <i className="camp-art camp-full" />
      <i className="camp-star" />
    </span>
  );
}

/** The "no tent here" mark: a small tuft. */
function GrassMark() {
  return (
    <svg viewBox="0 0 100 100" className="camp-tuft" aria-hidden="true">
      <path d="M39 64Q37 50 31 41M50 64Q50 46 52 34M61 64Q63 51 69 42" />
    </svg>
  );
}

/** The board's own finish: the light walking to every tent, or the gate shutting on the ones still to pitch. */
export interface CampFinish {
  kind: "win" | "loss";
  /** Loss: the deal's tents the player hadn't pitched. */
  missing?: ReadonlySet<number>;
  /** Loss: the player's tents that aren't in the deal's layout (their light goes out). */
  wrong?: ReadonlySet<number>;
  walk?: CampWalk;
}

/** ms from the gate to the farthest tent, and when a tent's light catches on the win. */
const WALK_FROM_MS = 260;
const stepMs = (walk: CampWalk | undefined) => (walk?.far ? Math.min(240, 2_250 / walk.far) : 0);
export function lanternAt(index: number, tents: number): number {
  return Math.round(350 + (tents > 1 ? index * Math.min(190, 2_000 / (tents - 1)) : 0));
}

/** The lit ways over the field: gold on the win, dashed and short-lived on the loss. */
function Ways({ walk, size, height, kind }: { walk: CampWalk; size: number; height: number; kind: "win" | "loss" }) {
  const step = stepMs(walk);
  const runs = (className: string) =>
    walk.runs.map((run, i) => (
      <path key={i} d={run.d} pathLength={kind === "win" ? 1 : undefined} className={className} style={{ "--at": `${Math.round(WALK_FROM_MS + run.from * step)}ms`, "--for": `${Math.round(run.steps * step)}ms` } as CSSProperties} />
    ));
  return (
    <svg className="camp-ways" data-kind={kind} viewBox={`0 0 ${size} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      {kind === "win" ? (
        <>
          {runs("camp-way camp-way-wide")}
          {runs("camp-way camp-way-mist")}
          {runs("camp-way camp-way-glow")}
          {runs("camp-way camp-way-warm")}
          {runs("camp-way camp-way-rim")}
          {runs("camp-way camp-way-core")}
          {walk.runs.map((run, i) => (
            <path
              key={i}
              d="M0-.36L.05-.05 .3 0 .05 .05 0 .36-.05 .05-.3 0-.05-.05Z"
              className="camp-head"
              style={{ offsetPath: `path("${run.d}")`, "--at": `${Math.round(WALK_FROM_MS + run.from * step)}ms`, "--for": `${Math.round(run.steps * step)}ms` } as CSSProperties}
            />
          ))}
        </>
      ) : (
        runs("camp-way camp-way-dash")
      )}
    </svg>
  );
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
  countSize = 18,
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
  countSize?: number;
  /** Live play turns a sign gold once its line is complete; the reveal keeps every sign wooden. */
  dimDone?: boolean;
  /** The solve: lanterns light in every tent. */
  lit?: boolean;
  /** Reveal: tents that are not in the solution (a red ring). */
  wrongTents?: ReadonlySet<number> | undefined;
  /** Reveal: the solution's tents the player didn't pitch (a dashed outline). */
  missedTents?: ReadonlySet<number> | undefined;
  /** Live play: the board's own win or loss, held until the screen goes (`still`: its last frame, nothing moving). */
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
  const step = stepMs(finish?.walk);
  /** When the light reaches a tent on the win: its walk from the gate, or one after another on a field with no gate. */
  const litAt = (cell: number, index: number) => {
    const steps = finish?.walk?.reach.get(cell);
    return steps ? Math.round(WALK_FROM_MS + steps * step) : lanternAt(index, tents.length);
  };
  const camp = { size, height, trees, rowCounts, colCounts, gates, hedges };
  const reached = gates?.length ? tentsLit(camp, tents) : null;
  const ground = gates?.length && showGround ? tentsOpenGround(camp, tents) : null;
  // The plaques follow the sign column: 26 x 22 px with 18 px figures in play, 11 px figures at least.
  const signH = Math.round(Math.max(13, Math.min(22, countSize * 0.72)));
  const signFont = Math.round(Math.max(11, Math.min(18, countSize * 0.6)));
  const field = { gridColumn: "2 / -1", gridRow: `2 / ${height + 2}` };
  return (
    <div
      className="camp-board"
      data-logic2="tents"
      data-camp=""
      data-small={countSize < 26 ? "" : undefined}
      data-camp-finish={finish?.kind}
      data-last-site={finish?.kind === "loss" && missed?.size === 1 && !wrong?.size ? "" : undefined}
      data-camp-lit={lanterns ? "" : undefined}
      style={
        {
          gridTemplateColumns: `${countSize}px repeat(${size}, minmax(0, 1fr))`,
          "--camp-sign-h": `${signH}px`,
          "--camp-sign-font": `${signFont}px`,
          "--camp-cols": size,
          "--camp-rows": height,
        } as CSSProperties
      }
    >
      {/* The field in its timber frame (behind the squares) and the loss's dusk over it (under the tents). Placed by grid
          lines, positioned out of the flow, so no square moves. */}
      <span aria-hidden="true" className="camp-field" style={field} />
      <span aria-hidden="true" className="camp-dusk" style={field} />
      {finish?.walk?.runs.length ? (
        <span aria-hidden="true" className="camp-over" style={field}>
          <Ways walk={finish.walk} size={size} height={height} kind={finish.kind} />
        </span>
      ) : null}
      <span />
      {colCounts.map((count, c) => (
        <span
          key={`c${c}`}
          className="camp-plaque"
          data-sign={`c${c}`}
          data-sign-col=""
          data-none={count === 0 ? "" : undefined}
          data-hidden={count < 0 ? "" : undefined}
          data-met={dimDone && count >= 0 && cols[c] === count ? "" : undefined}
        >
          {count < 0 ? "?" : count}
        </span>
      ))}
      {Array.from({ length: height }, (_, r) => [
        <span
          key={`r${r}`}
          className="camp-plaque"
          data-sign={`r${r}`}
          data-sign-row=""
          data-none={rowCounts[r] === 0 ? "" : undefined}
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
                  ...(lanterns && mark === 1 ? { "--at": finish ? `${litAt(cell, tentIndex)}ms` : "0ms" } : {}),
                } as CSSProperties
              }
              className="camp-square"
              data-tent-cell={cell}
              data-lantern={reached && mark === 1 ? (reached.has(cell) ? "lit" : "dark") : undefined}
              data-cut={cutOff?.has(cell) && mark === 1 && !reached?.has(cell) ? "" : undefined}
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
              {tree ? <Tree cell={cell} /> : mark === 1 ? <Tent /> : ghost ? <Tent ghost /> : mark === 2 ? <GrassMark /> : null}
              {ground?.has(cell) ? <span aria-hidden="true" className="camp-reached" /> : null}
              {gates?.filter((g) => g.cell === cell).map((g) => <CampEdge key={g.side} side={g.side} kind="gate" />)}
              {hedges?.filter(([a]) => a === cell).map(([a, b]) => <CampEdge key={b} side={b === a + 1 ? "e" : "s"} kind="hedge" />)}
            </button>
          );
        }),
      ])}
    </div>
  );
}

/** tentsRev 1: a gate (two posts with lamps, its two leaves closed) or a hedge, on one side of its square. */
function CampEdge({ side, kind }: { side: "n" | "e" | "s" | "w"; kind: "gate" | "hedge" }) {
  if (kind === "hedge") return <span role="img" aria-label="Hedge" data-camp-edge="hedge" data-side={side} className="camp-hedge" />;
  return (
    <span role="img" aria-label="Gate" data-camp-edge="gate" data-side={side} className="camp-gate">
      <i className="camp-burst" />
      <svg viewBox="0 0 48 34" aria-hidden="true">
        <path className="camp-post" d="M.7 8H7.6V33.500H.7ZM40.400 8H47.300V33.500H40.400Z" />
        <path className="camp-grit" d="M2.200 12.500V14M5.800 14.500V16.500M3.200 17.500V20M6.200 20.500V22M2.400 23V25M5 25.500V27M42.200 13V15M45.600 11.500V13M44 16.500V19M46 20V22.500M42 21.500V23M44.200 24.500V26.500" />
        <path className="camp-post-foot" d="M.7 29H7.600V33.500H.7ZM40.400 29H47.300V33.500H40.400Z" />
        <g className="camp-leaf" data-leaf="l">
          <path className="camp-rail" d="M3 11 24 13M3 23.5 24 25.5" />
          <path className="camp-brace" d="M3 23 24 13" />
        </g>
        <g className="camp-leaf" data-leaf="r">
          <path className="camp-rail" d="M45 11 24 13M45 23.5 24 25.5" />
          <path className="camp-brace" d="M45 23 24 13" />
        </g>
        <g className="camp-open">
          <path className="camp-rail" strokeWidth="3.4" d="M6 11-6 24M42 11 54 24" />
          <path className="camp-brace" d="M-6 24 6 19M54 24 42 19" />
        </g>
        <circle className="camp-knob" cx="4.1" cy="5.6" r="3.9" />
        <circle className="camp-knob" cx="43.9" cy="5.6" r="3.9" />
        <path className="camp-knob-lit" d="M3.300 2.800a1.700 1.700 0 1 0 .1 0ZM43.100 2.800a1.700 1.700 0 1 0 .1 0Z" />
      </svg>
    </span>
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
        countSize={18}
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
  /** The count on the screen: taps on the field, less those undone (display only; kept beside the marks for a reload). */
  const [moves, setMoves] = useStageState<number>(stateKey ?? "tents", "tentsMoves", () => 0);
  const submitted = useRef(false);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const fxQueue = useRef<{ cell: number; next: Mark; touching: number[]; metNow: string[]; lonely: boolean } | null>(null);
  // Effects for the last tap, once the board shows it (the kit animates the pieces only; nothing waits on it).
  useEffect(() => {
    const fx = fxQueue.current;
    fxQueue.current = null;
    const root = boardRef.current;
    if (!fx || !root) return;
    const cellEl = (c: number) => root.querySelector<HTMLElement>(`[data-tent-cell="${c}"]`);
    // Each tap's own small effect: a tent pitched or a grass patch drops in; a cleared square gives a small press.
    if (fx.next === 1) gameFx("drop", cellEl(fx.cell)?.querySelector(".camp-tent"), { silent: true });
    else if (fx.next === 2) gameFx("drop", cellEl(fx.cell)?.querySelector(".camp-tuft"), { silent: true });
    else gameFx("tap", cellEl(fx.cell), { silent: true });
    // A mistake: a small shake on the tents at fault (the kit's "wrong": a dim flicker under reduced motion).
    if (fx.touching.length) {
      soundCue("tents.touch");
      for (const c of [fx.cell, ...fx.touching]) gameFx("wrong", cellEl(c)?.querySelector(".camp-tent"), { silent: true, noHaptic: true });
    } else if (fx.lonely) {
      soundCue("tents.lonely");
      gameFx("wrong", cellEl(fx.cell)?.querySelector(".camp-tent"), { silent: true, noHaptic: true });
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
  useLogicCounter(`Tents ${tents.length}/${data?.trees.length ?? 0}`);
  /** The boards before each change, for Undo (a Reset is one change, so it can be undone). */
  const [history, setHistory] = useState<{ marks: Mark[]; moves: number }[]>([]);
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

  const end = useLookEnd("tents");
  // The finish the board draws: the win's light walks to the player's own tents; the loss shows the ways and the places of
  // the deal's layout, worked out on the phone from the public half.
  const ending = end?.result ?? null;
  const finish = useMemo((): CampFinish | null => {
    if (!ending || !data) return null;
    if (ending === "win") return { kind: "win", walk: campWalk(data, tents) };
    const answer = solveCamp(data) ?? [];
    const pitched = new Set(tents);
    return {
      kind: "loss",
      wrong: new Set(answer.length ? tents.filter((t) => !answer.includes(t)) : []),
      missing: new Set(answer.filter((t) => !pitched.has(t))),
      walk: campWalk(data, answer),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ending, encoded]);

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
    setHistory((h) => [...h.slice(-199), { marks, moves }]);
    setMoves(moves + 1);
    setMarks((current) => current.map((mark, index) => (index === cell ? nextMark : mark)));
  };

  const active = !locked && !submitted.current && !finish;
  const canUndo = active && history.length > 0;
  const canReset = active && marks.some((m) => m !== 0);
  const undo = () => {
    if (!canUndo) return;
    soundCue("tents.undoStep");
    gameFx("tap", document.querySelector("[data-tents-undo]"), { silent: true });
    const back = history[history.length - 1]!;
    setMarks(back.marks);
    setMoves(back.moves);
    setHistory((h) => h.slice(0, -1));
  };
  const reset = () => {
    if (!canReset) return;
    soundCue("tents.resetCamp");
    gameFx("tap", document.querySelector("[data-tents-reset]"), { silent: true });
    setHistory((h) => [...h.slice(-199), { marks, moves }]);
    setMarks(marks.map(() => 0 as Mark));
    setMoves(0);
  };
  actions.current = { undo, reset };

  return (
    <LookStage
      game="tents"
      solved={solving}
      end={end}
      count={`${moves} ${moves === 1 ? "move" : "moves"}`}
      easy={height < size ? { cols: size, rows: height, maxCell: 44, around: [38, 55] } : undefined}
      actions={
        <LookActions dock="tents" data-game-controls="actions">
          <LookButton tone="green" attrs={{ "data-tents-undo": "" }} disabled={!canUndo} onPress={undo}>
            Undo
          </LookButton>
          <LookButton tone="green" attrs={{ "data-tents-reset": "" }} disabled={!canReset} onPress={reset}>
            Reset
          </LookButton>
        </LookActions>
      }
    >
      <div ref={boardRef} className="camp-fit" data-camp-room="" style={{ "--camp-cols": size, "--camp-rows": height } as CSSProperties}>
        <Board
          size={size}
          height={height}
          trees={data.trees}
          rowCounts={data.rowCounts}
          colCounts={data.colCounts}
          marks={marks}
          onTap={locked || finish ? undefined : tap}
          countSize={34}
          lit={solving}
          finish={finish}
          gates={data.gates}
          hedges={data.hedges}
          cutOff={cutOff}
        />
      </div>
      {/* Said, not drawn: the tent itself is ringed (no words on the play screen). */}
      {lonelyTents > 0 ? (
        <p className="sr-only" role="status" data-tents-lonely={lonelyTents}>
          {lonelyTents === 1 ? "A tent has no tree beside it" : `${lonelyTents} tents have no tree beside them`}
        </p>
      ) : null}
    </LookStage>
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
    <div className="camp-reveal">
      <Board
        size={puzzle.size}
        height={height}
        trees={puzzle.trees}
        rowCounts={puzzle.rowCounts}
        colCounts={puzzle.colCounts}
        marks={marks}
        // A tall board is drawn smaller to fit: its signs start larger, so they are never under 10 px.
        countSize={height > 10 ? 25 : 20}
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
  Stage: memo(Stage, sameLockedBoard),
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({ finishMs: { win: TENTS_WIN_MS, loss: TENTS_LOSS_MS }, Box: TentsBox }),
};
