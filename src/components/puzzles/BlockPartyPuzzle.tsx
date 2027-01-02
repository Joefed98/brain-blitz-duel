import { usePatternCounter } from "@/components/puzzles/pattern/PatternCounter";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import {
  BlockArtDefs,
  BlockBoardArt,
  BlockDropFlash,
  BlockFinishFlashes,
  BlockGapsFx,
  BlockPiecesArt,
  BlockSweepFx,
  JoinArt,
  BlockColsContext,
  BlockLitContext,
  PieceArt,
  sweepDelay,
} from "@/components/puzzles/pattern/blockPartyArt";
import { useShownState, useStageState } from "@/lib/duel/stageState";
import { gameFx, releaseGameFx } from "@/lib/fx/kit";
import { soundCue, useSolveMoment } from "@/lib/fx/patternFx";

import { GLYPH_COLOURS } from "@/components/duel/ShapeGlyph";
import {
  gridColRowAt,
  type DragInfo,
  liftStyle,
  useDragSnap,
  usePrefersReducedMotion,
} from "@/components/puzzles/GridDrag";
import { TAP_SLIP_PX } from "@/components/puzzles/touch";
import {
  absoluteCells,
  blockGeometry,
  encodeBlockAnswer,
  encodePlacements,
  offsetsSize,
  orientationOffsets,
  tapPose,
  type Offsets,
} from "@/lib/duel/blockParty";
import {
  BLOCK_COLS as N,
  BLOCK_TIME_MS,
  type BlockPartyPuzzleData,
  type BlockPlacement,
} from "@/lib/duel/types";
import { boardConnectors, joinState, poseOf, posedConnectors, type JoinState } from "@/lib/duel/blockJoins";
import { usesPatternDec22 } from "@/lib/duel/patternDec22";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { Button } from "@/design/components/Button";
import { useGameKeys } from "@/lib/desktop";
import { usesPatternNov15 } from "@/lib/duel/patternNov15";
import { squareBoard } from "@/lib/gameFrame/placement";
import { PlayCount } from "@/components/frame/Placement";
import { LookActions, LookButton, LookIcon, useFinishClock } from "@/components/puzzles/pattern/looks/lookKit";
import { TESSELLATE_FINISH_MS, TRAY_GAP_X, TessellateGems, TessellateLoss, TessellateWin, trayFlow } from "@/components/puzzles/pattern/looks/tessellateLook";
import { useBoardFinish, type FrameFigure } from "@/components/frame/PuzzleFrame";
import { BOARD_FINISH_REDUCED_MS } from "@/lib/frame/puzzleFrame";

/** One distinct fill per piece, shared by the tray and board. */
const PIECE_COLOURS = [
  GLYPH_COLOURS.RED,
  GLYPH_COLOURS.BLUE,
  GLYPH_COLOURS.GREEN,
  GLYPH_COLOURS.PURPLE,
  GLYPH_COLOURS.PINK,
  GLYPH_COLOURS.ORANGE,
  GLYPH_COLOURS.BROWN,
  GLYPH_COLOURS.YELLOW,
  "var(--color-foreground)",
  // Stage 3 (levels): Expert's U and P, as their sprites (blockparty.py cyan, slate).
  "#2FD3EE",
  "#7F8AA3",
];

const pct = (value: number, n: number = N) => `${(value * 100) / n}%`;

type Size = { width: number; height: number };
/** A state update that keeps the current size (no re-render) when the new one is within half a pixel. */
const sameSize = (next: Size) => (current: Size) =>
  Math.abs(current.width - next.width) < 0.5 && Math.abs(current.height - next.height) < 0.5 ? current : next;

export function pieceColour(piece: number): string {
  return PIECE_COLOURS[piece] ?? "var(--color-foreground)";
}

/** A small drawing of one piece, used in the tray. */
function PieceGlyph({
  offsets,
  piece,
  cell,
  onCellPointerDown,
  turn,
  joins,
}: {
  offsets: Offsets;
  /** The piece's index (its colour). */
  piece: number;
  cell: number;
  onCellPointerDown?:
    ((event: React.PointerEvent<HTMLDivElement>, row: number, col: number) => void) | undefined;
  /** The tap that just changed this piece's pose, for a short turn animation. */
  turn?: "turn" | "flip" | undefined;
  /** blockRev 5: its studs and sockets in this pose. */
  joins?: ReturnType<typeof posedConnectors> | undefined;
}) {
  const { rows, cols } = offsetsSize(offsets);
  return (
    <div
      className={`relative ${turn === "turn" ? "bp-glyph-turn" : turn === "flip" ? "bp-glyph-flip" : ""}`}
      style={{ width: cols * cell, height: rows * cell, touchAction: "none" }}
      aria-hidden="true"
    >
      {/* The hit cells (unchanged geometry), then the art beneath them. */}
      {offsets.map(([r, c], index) => (
        <div
          key={index}
          onPointerDown={onCellPointerDown ? (event) => onCellPointerDown(event, r, c) : undefined}
          className="absolute z-[1]"
          style={{
            left: c * cell,
            top: r * cell,
            width: cell - 2,
            height: cell - 2,
          }}
        />
      ))}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        viewBox={`0 0 ${cols * 100} ${rows * 100}`}
        aria-hidden="true"
      >
        <PieceArt cells={offsets} piece={piece} tray />
      </svg>
      {joins?.length ? <JoinArt joins={joins} rows={rows} cols={cols} /> : null}
    </div>
  );
}

/** The pegged board with a set of placements drawn on it. */
export function BlockBoard({
  blockers,
  placements,
  size,
  children,
  boardRef,
  flash,
  celebrate,
  finish,
  cols = N,
  lit,
  joins,
}: {
  blockers: number[];
  placements: BlockPlacement[];
  /** The board's width in cells (7 on blockRev 1). */
  cols?: number;
  size?: number;
  children?: React.ReactNode;
  boardRef?: React.Ref<HTMLDivElement>;
  /** Stage only (stage 2): the last drop, whose covered squares flash once (`n` counts drops). */
  flash?: { cells: number[]; n: number } | null | undefined;
  /** Stage only: the completion shine is running. */
  celebrate?: boolean;
  /** Stage only (the Pattern redesign, 14 Dec 2026): the round's in-world finish on the board. */
  finish?: BlockFinish | null | undefined;
  /** Stage only (the Pattern redesign's lit look, 14 Dec 2026): the gallery's vector board and blocks, a square `cell` px. */
  lit?: { cell: number; jewel?: boolean } | null | undefined;
  /** blockRev 5: the studs and sockets of the placed pieces, which of them clash and which have met. */
  joins?: { on: ReturnType<typeof boardConnectors>; clashing: ReadonlySet<number>; joined?: ReadonlySet<number> } | null | undefined;
}) {
  const wave = useMemo(() => {
    if (!celebrate) return null;
    return new Map(placements.map((placement) => [placement.piece, sweepDelay(placement.cells, cols)]));
  }, [celebrate, placements, cols]);
  // The redesign's win finish: each re-dropped piece's fall starts a stagger before it lands.
  const falls = useMemo(
    () => (finish?.kind === "win" ? new Map(finish.drops.map((d) => [d.piece, d.atMs - BP_FINISH_FALL_MS])) : null),
    [finish],
  );
  return (
    <BlockLitContext.Provider value={lit ?? null}>
    <BlockColsContext.Provider value={cols}>
    <BlockArtDefs>
      <div
        ref={boardRef}
        className="bp-board relative aspect-square w-full"
        data-celebrate={celebrate ? "on" : undefined}
        style={size ? { width: size, height: size } : undefined}
      >
        <BlockBoardArt blockers={blockers} />
        <BlockPiecesArt placements={placements} colourFor={pieceColour} wave={wave} falls={falls} />
        {joins?.on.length ? <JoinArt joins={joins.on.map((k) => ({ ...k, r: Math.floor(k.cell / cols), c: k.cell % cols }))} rows={cols} cols={cols} clashing={joins.clashing} joined={joins.joined} /> : null}
        {flash ? <BlockDropFlash key={flash.n} cells={flash.cells} /> : null}
        {celebrate && <BlockSweepFx blockers={blockers} />}
        {finish?.kind === "win" ? (
          <>
            <BlockFinishFlashes drops={finish.drops} />
            <BlockSweepFx key={`win-${finish.n}`} blockers={blockers} atMs={finish.sweepAt} />
            {/* After the light has crossed, the finished board stays lit (Joe's frame rule: a win is unmistakable). */}
            <span key={`hold-${finish.n}`} className="bp-win-hold" aria-hidden="true" style={{ animationDelay: `${finish.sweepAt + BP_FINISH_SWEEP_MS - 120}ms` }} />
          </>
        ) : null}
        {finish?.kind === "loss" ? <BlockGapsFx key={`loss-${finish.n}`} gaps={finish.gaps} /> : null}
        {children}
      </div>
    </BlockArtDefs>
    </BlockColsContext.Provider>
    </BlockLitContext.Provider>
  );
}

/**
 * The round's in-world finish on the board (the Pattern redesign, 14 Dec 2026; gallery round 3; display only): a win
 * brings the last pieces placed down again one by one, each locking in with a flash, then a light sweeps the board; a
 * loss lights the free squares no piece reached in red and greys the pieces still on the shelf.
 */
export type BlockFinish =
  | { kind: "win"; n: number; drops: { piece: number; cells: number[]; atMs: number }[]; sweepAt: number }
  | { kind: "loss"; n: number; gaps: number[] };

/** The redesign's board frame (px each side), the shelf's least height and its lit front lip (px). */
export const BP_RIM = 10;
export const BP_SHELF_MIN = 96;
export const BP_SHELF_LIP = 10;
/** How far the frame reads the board past its box: the tray padding above (10) and the frame's shadow below (20). */
export const BP_FRAME_REACH = 30;

/** The win's re-drops: how many of the last pieces, their stagger and fall (ms). */
export const BP_FINISH_DROPS = 3;
export const BP_FINISH_STAGGER_MS = 110;
export const BP_FINISH_FALL_MS = 180;
/** The light's crossing (bp-shine's length) and the loss's glow (bp-gap-glow's length), ms. */
export const BP_FINISH_SWEEP_MS = 480;
export const BP_FINISH_LOSS_MS = 800;

/** When each re-drop lands and when the sweep starts, for `count` pieces (pure, for the check). */
export function blockWinPlan(count: number): { landAt: number[]; sweepAt: number; total: number } {
  const m = Math.max(0, Math.min(BP_FINISH_DROPS, count));
  const landAt = Array.from({ length: m }, (_, k) => k * BP_FINISH_STAGGER_MS + BP_FINISH_FALL_MS);
  const sweepAt = m ? landAt[m - 1]! : 0;
  return { landAt, sweepAt, total: sweepAt + BP_FINISH_SWEEP_MS };
}

/** The free squares no placed piece covers (pure, for the check). */
export function blockGaps(cells: number, blockers: readonly number[], placements: readonly BlockPlacement[]): number[] {
  const taken = new Set<number>(blockers);
  for (const p of placements) for (const c of p.cells) taken.add(c);
  return Array.from({ length: cells }, (_, i) => i).filter((i) => !taken.has(i));
}

interface DragItem {
  piece: number;
  from: "tray" | "board";
  grabR: number;
  grabC: number;
}

interface BlockPartyPuzzleProps {
  puzzle: BlockPartyPuzzleData;
  phaseStartedAt: number;
  now: number;
  locked: boolean;
  onSubmit: (answer: string) => void;
  /** The answer as it stands, for the room's time-out (a reveal that arrives before this stage locks in). */
  onDraftAnswer?: ((answer: string) => void) | undefined;
  /** The round's key: the board is kept under it (stageState.ts), so a re-mount or a reload goes on with it. */
  stateKey?: string | undefined;
}

/**
 * How long a tap waits for a second tap before it turns the piece (the Pattern overhaul, 15 Nov 2026): a double tap
 * only flips, so the turn is shown once the window has passed. Display and sound only (the pose is the same).
 */
export const DOUBLE_TAP_MS = 260;

/** The December 2026 look's bottom row (45px) and the gap above it. */
const LOOK_ACTIONS_H = 53;

export function BlockPartyPuzzle({
  puzzle,
  phaseStartedAt,
  now,
  locked,
  onSubmit,
  onDraftAnswer,
  stateKey,
}: BlockPartyPuzzleProps) {
  const ownKey = useId();
  const keep = stateKey ?? `blockparty-${ownKey}`;
  const reduced = usePrefersReducedMotion();
  // blockRev 1 (depth batch 4): the 7×7 board, sixteen pegs and nine pieces (a Plus for the Dot).
  const geo = blockGeometry(puzzle);
  const n = geo.cols;
  // blockRev 4 (the Pattern overhaul): Undo and Reset, and the answer reports its illegal drops.
  const overhaul = usesPatternNov15(puzzle, "blockparty");
  // blockRev 5 (22 Dec 2026): studs and sockets. The figure counts the drops that made a clash (5 points each); lifting
  // any piece is free, so there is no Undo.
  const connectors = usesPatternDec22(puzzle, "blockparty") ? (puzzle.connectors ?? []) : null;
  const layoutRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const [layoutSize, setLayoutSize] = useState({ width: 348, height: 480 });
  const [traySize, setTraySize] = useState({ width: 348, height: 234 });
  const [actionsH, setActionsH] = useState(0);
  const readSizes = useRef<(() => void) | null>(null);
  const [placed, setPlaced] = useStageState<BlockPlacement[]>(keep, "blockPlaced", () => []);
  const [history, setHistory] = useStageState<BlockPlacement[][]>(keep, "blockHistory", () => []);
  // The redesign's big figure (14 Dec 2026; display only, nothing is graded from it): legal drops against par, the
  // tray's piece count (each piece placed once). Undo gives a drop back; Reset and taking a piece off count nothing.
  const [moves, setMoves] = useStageState(keep, "blockMoves", () => 0);
  const movesRef = useRef(0);
  movesRef.current = moves;
  const [moveHistory, setMoveHistory] = useStageState<number[]>(keep, "blockMoveHistory", () => []);
  const [finish, setFinish] = useState<BlockFinish | null>(null);
  // Inside a round's layout the frame plays the win on the board (useBoardFinish below), so the solve moment's own
  // shine is left to it; elsewhere (an intro demo) the solve moment shines as before.
  const [framed, setFramed] = useState(false);
  const [illegal, setIllegal] = useStageState(keep, "blockIllegal", () => 0);
  const [pose, setPose] = useStageState<Record<number, { rot: number; flip: boolean }>>(keep, "blockPose", () => ({}));
  // A single tap's turn, held back for the double-tap window: the pose the piece shows until then.
  const [held, setHeld] = useShownState<{ piece: number; pose: { rot: number; flip: boolean } } | null>(keep, "held", null);
  const heldTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** The December 2026 look: the piece raised from the tray into the holder on the board (display only). */
  const [holder, setHolder] = useShownState<number | null>(keep, "holder", null);
  const [ghost, setGhost] = useShownState<{ cells: number[]; legal: boolean; joins?: JoinState } | null>(keep, "ghost", null);
  const lastTap = useRef<{ piece: number; at: number } | null>(null);
  const lifted = useRef<number | null>(null);
  // The last legal drop (stage 2): the piece's drop effect and its squares' flash play once for each.
  const [returning, setReturning] = useState<number | null>(null);
  const [drop, setDrop] = useState<{ piece: number; cells: number[]; n: number } | null>(null);
  const submitted = useRef(false);
  const placedRef = useRef<BlockPlacement[]>([]);
  placedRef.current = placed;
  const illegalRef = useRef(0);
  illegalRef.current = illegal;

  const encode = useCallback(
    (list: BlockPlacement[], drops: number) => (overhaul && !connectors ? encodeBlockAnswer(list, drops) : encodePlacements(list)),
    [overhaul, connectors === null],
  );

  const offsetsFor = useCallback(
    (piece: number) => {
      const state = pose[piece] ?? { rot: 0, flip: false };
      return orientationOffsets(piece, state.rot, state.flip, geo.pieces);
    },
    [pose],
  );
  /** What the tray shows: a turn still inside the double-tap window shows the pose before it. */
  const shownOffsetsFor = useCallback(
    (piece: number) =>
      held?.piece === piece ? orientationOffsets(piece, held.pose.rot, held.pose.flip, geo.pieces) : offsetsFor(piece),
    [held, offsetsFor],
  );

  /** A piece on these squares in the pose it is in (its pose is kept only for the studs and sockets). */
  const placementOf = useCallback(
    (piece: number, cells: number[]): BlockPlacement => {
      const at = pose[piece] ?? { rot: 0, flip: false };
      return connectors ? { piece, cells, pose: poseOf(at.rot, at.flip) } : { piece, cells };
    },
    [pose, connectors === null],
  );
  /** Whether a board is finished: every square covered and, on blockRev 5, every stud in its socket. */
  const complete = (list: BlockPlacement[]) => {
    if (list.reduce((sum, entry) => sum + entry.cells.length, 0) < geo.free) return false;
    if (!connectors) return true;
    const state = joinState(connectors, list, puzzle.blockers, geo);
    return state.clashing.size === 0 && state.matched === connectors.length / 2;
  };

  // A full board with a stud out of its socket isn't finished: it shows one square short.
  const filled = placed.reduce((sum, entry) => sum + entry.cells.length, 0);
  const covered = filled < geo.free || complete(placed) ? filled : geo.free - 1;
  const celebrating = useSolveMoment(covered >= geo.free, "blockparty.solve");
  const inFrame = useInFrame();
  const [turned, setTurned] = useState<{ piece: number; kind: "turn" | "flip"; n: number } | null>(
    null,
  );

  /** Shows a held turn now (the window passed, or the piece is being dragged). */
  const heldRef = useRef(held);
  heldRef.current = held;
  const releaseHeld = useCallback((sound: boolean) => {
    if (heldTimer.current) clearTimeout(heldTimer.current);
    heldTimer.current = null;
    const current = heldRef.current;
    if (!current) return;
    heldRef.current = null;
    setHeld(null);
    setTurned((t) => ({ piece: current.piece, kind: "turn", n: (t?.n ?? 0) + 1 }));
    if (sound) soundCue("blockparty.turn");
  }, []);
  useEffect(() => () => {
    if (heldTimer.current) clearTimeout(heldTimer.current);
  }, []);

  const lockIn = useCallback(
    (final: BlockPlacement[]) => {
      if (submitted.current) return;
      submitted.current = true;
      onSubmit(encode(final, illegalRef.current));
    },
    [onSubmit, encode],
  );

  // Every change goes to the room as a draft, so a reveal that arrives before this stage locks in
  // (a backgrounded phone, a stalled clock) still sends the answer as it stands, never "".
  useEffect(() => {
    onDraftAnswer?.(encode(placed, illegal));
  }, [placed, illegal, onDraftAnswer, encode]);

  useEffect(() => {
    if (locked) return;
    // A level's own clock (stage 3: Expert's 90 s), else the game's 60 s.
    const remaining = phaseStartedAt + (puzzle.timeLimitMs ?? BLOCK_TIME_MS) - now;
    if (remaining <= 600) lockIn(placedRef.current);
  }, [locked, now, phaseStartedAt, lockIn, puzzle.timeLimitMs]);

  /** A new board: Undo can give it back (blockRev 4). `drop`: a legal drop, one move on the figure. */
  const commit = useCallback((next: BlockPlacement[], drop = false) => {
    const before = placedRef.current;
    const beforeMoves = movesRef.current;
    setHistory((current) => [...current, before]);
    setMoveHistory((current) => [...current, beforeMoves]);
    setPlaced(next);
    if (drop) setMoves(beforeMoves + 1);
  }, []);

  /** Where the piece would land if dropped with the pointer here (`over`: the pointer is over the board). */
  const landing = useCallback(
    (item: DragItem, x: number, y: number): { over: boolean; cells: number[] | null } => {
      const at = gridColRowAt(boardRef.current, x, y, n, n);
      if (!at) return { over: false, cells: null };
      const offsets = offsetsFor(item.piece);
      const row = at.row - item.grabR;
      const col = at.col - item.grabC;
      return { over: true, cells: absoluteCells(offsets, row, col, n) };
    },
    [offsetsFor, n],
  );

  const blockedCells = useCallback(
    (skip: number) => {
      const taken = new Set<number>(puzzle.blockers);
      for (const entry of placed) {
        if (entry.piece === skip) continue;
        for (const cell of entry.cells) taken.add(cell);
      }
      return taken;
    },
    [placed, puzzle.blockers],
  );

  /*
   * The effects (stage 2, the effects kit; presentation only: they observe the moves this stage already decided and
   * never hold a move up). Every effect animates a piece's own element: a tray piece's slot (`data-bp-tray-piece`),
   * the wrapper that follows the finger (`data-bp-move`), the lift wrapper inside it (`data-bp-lift`), or the placed
   * piece's group on the board (`data-bp-piece`), never the board, the arena or the tray holding the hit areas. The
   * game plays its own cue for each moment, so every kit call is `silent`.
   */
  const trayPart = useCallback((piece: number, part?: "move" | "lift"): HTMLElement | null => {
    const slot = layoutRef.current?.querySelector<HTMLElement>(`[data-bp-tray-piece="${piece}"]`) ?? null;
    return part ? (slot?.querySelector<HTMLElement>(`[data-bp-${part}]`) ?? null) : slot;
  }, []);
  const boardPiece = useCallback(
    (piece: number): Element | null => boardRef.current?.querySelector(`[data-bp-piece="${piece}"]`) ?? null,
    [],
  );
  /** The element that rises under the finger for a dragged piece. */
  const liftOf = useCallback(
    (item: DragItem) => (item.from === "tray" ? trayPart(item.piece, "lift") : boardPiece(item.piece)),
    [trayPart, boardPiece],
  );

  // Turn and flip: the CSS spin on the glyph (bp-glyph-turn / -flip) with the kit's tap on the lift wrapper, the
  // click; under reduced motion the spin is cut and the tap is the kit's 120 ms crossfade.
  useLayoutEffect(() => {
    // Not while that piece is up under the finger (a held turn shown by the drag): the pick-up keeps its lift.
    if (turned && lifted.current !== turned.piece) gameFx("tap", trayPart(turned.piece, "lift"), { silent: true });
  }, [turned, trayPart]);
  // A legal drop: the piece comes down with the kit's squash (its BlockDropFlash lights the covered squares).
  useLayoutEffect(() => {
    if (drop) gameFx("drop", boardPiece(drop.piece), { silent: true });
  }, [drop, boardPiece]);

  /** A tray piece let go where it can't stay glides back into its slot from where the finger left it (FLIP). */
  const returnTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (returnTimer.current) clearTimeout(returnTimer.current);
  }, []);
  const slideHome = useCallback(
    (info: DragInfo<DragItem>) => {
      setReturning(info.item.piece);
      if (returnTimer.current) clearTimeout(returnTimer.current);
      returnTimer.current = setTimeout(() => setReturning(null), 400);
      gameFx("slide", trayPart(info.item.piece, "move"), { from: { x: info.dx, y: info.dy }, silent: true });
    },
    [trayPart],
  );

  /**
   * An illegal drop: a dull thud as the piece goes back, and (blockRev 4) one off the clean-drops bonus. A tray piece
   * slides back to its slot from where it was let go (the kit's slide, FLIP) and its slot gives the kit's refused
   * shake; a placed piece, which never left the board, shakes where it is.
   */
  const refuse = useCallback(
    (info?: DragInfo<DragItem>) => {
      soundCue("blockparty.illegal");
      if (overhaul && !connectors) setIllegal((current) => current + 1);
      if (!info) return;
      if (info.item.from === "tray") {
        slideHome(info);
        gameFx("wrong", trayPart(info.item.piece), { silent: true, delayMs: 150 });
      } else {
        gameFx("wrong", boardPiece(info.item.piece), { silent: true });
      }
    },
    [overhaul, trayPart, boardPiece, slideHome],
  );

  const drag = useDragSnap<DragItem>({
    disabled: locked,
    onAbandon: (item) => {
      setGhost(null);
      if (lifted.current !== null) releaseGameFx(liftOf(item));
      lifted.current = null;
    },
    onMove: (info) => {
      // The first real movement picks the piece up (a held turn shows at once: the drag uses the turned shape).
      if (lifted.current === null && Math.hypot(info.dx, info.dy) > TAP_SLIP_PX) {
        lifted.current = info.item.piece;
        if (held?.piece === info.item.piece) releaseHeld(true);
        soundCue("blockparty.pickup");
        // The kit's pick-up: the piece rises and grows a touch under the finger, and stays up until it lands.
        gameFx("pickUp", liftOf(info.item), { silent: true });
      }
      const { cells } = landing(info.item, info.x, info.y);
      if (!cells) {
        setGhost(null);
        return;
      }
      const taken = blockedCells(info.item.piece);
      const legal = cells.every((cell) => !taken.has(cell));
      // The clash a drop here would make shows before the piece is let go.
      const joins = connectors && legal
        ? joinState(connectors, [...placed.filter((p) => p.piece !== info.item.piece), placementOf(info.item.piece, cells)], puzzle.blockers, geo)
        : undefined;
      setGhost({ cells, legal, ...(joins ? { joins } : {}) });
    },
    onDrop: (info) => {
      setGhost(null);
      // Whatever happens next, the lifted piece comes down (a legal drop then plays the kit's drop on its new spot).
      if (lifted.current !== null) releaseGameFx(liftOf(info.item));
      lifted.current = null;
      const moved = Math.hypot(info.dx, info.dy);

      // A tap on a tray piece rotates it; preserve the existing alternate pose gesture.
      if (moved <= TAP_SLIP_PX) {
        if (info.item.from === "board") {
          commit(placed.filter((entry) => entry.piece !== info.item.piece));
          soundCue("blockparty.pickup");
          return true;
        }
        const previous = lastTap.current;
        const double =
          previous && previous.piece === info.item.piece && Date.now() - previous.at < DOUBLE_TAP_MS;
        // A double tap is used up, so a third quick tap is a plain turn, never a second double.
        lastTap.current = double ? null : { piece: info.item.piece, at: Date.now() };
        const state = pose[info.item.piece] ?? { rot: 0, flip: false };
        if (double) {
          // The first tap's turn was never shown: the piece only flips (one sound).
          if (heldTimer.current) clearTimeout(heldTimer.current);
          heldTimer.current = null;
          setHeld(null);
          setTurned((current) => ({ piece: info.item.piece, kind: "flip", n: (current?.n ?? 0) + 1 }));
          soundCue("blockparty.flip");
          if (connectors) setHolder(info.item.piece);
        } else {
          // Another piece's held turn shows now; this one's waits out the double-tap window.
          if (held && held.piece !== info.item.piece) releaseHeld(true);
          if (heldTimer.current) clearTimeout(heldTimer.current);
          setHeld({ piece: info.item.piece, pose: state });
          heldTimer.current = setTimeout(() => {
            releaseHeld(true);
            if (connectors) setHolder(info.item.piece);
          }, DOUBLE_TAP_MS);
        }
        setPose((current) => {
          const state = current[info.item.piece] ?? { rot: 0, flip: false };
          // A double tap's first tap already turned the piece: tapPose takes that turn back as it flips.
          return { ...current, [info.item.piece]: tapPose(state, Boolean(double)) };
        });
        return true;
      }

      const { over, cells } = landing(info.item, info.x, info.y);
      if (!cells) {
        if (over) {
          // Let go over the board where it doesn't fit (off its edge): an illegal drop.
          refuse(info);
          return false;
        }
        // Dropped off the board: the piece goes back to the tray.
        if (info.item.from === "board") {
          commit(placed.filter((entry) => entry.piece !== info.item.piece));
          return true;
        }
        // A held piece let go off the board goes back to the tray.
        if (holder === info.item.piece) {
          setHolder(null);
          return true;
        }
        // A tray piece let go off the board glides home (no move, no sound).
        slideHome(info);
        return false;
      }
      const taken = blockedCells(info.item.piece);
      if (cells.some((cell) => taken.has(cell))) {
        refuse(info);
        return false;
      }

      const next = [
        ...placed.filter((entry) => entry.piece !== info.item.piece),
        placementOf(info.item.piece, cells),
      ];
      // blockRev 5: only a changed drop that puts this piece in a clash counts on the figure.
      const was = placed.find((entry) => entry.piece === info.item.piece);
      if (connectors && was && was.cells.length === cells.length && was.cells.every((cell) => cells.includes(cell))) return true;
      commit(next, connectors ? joinState(connectors, next, puzzle.blockers, geo).clashing.has(info.item.piece) : true);
      setDrop((current) => ({ piece: info.item.piece, cells, n: (current?.n ?? 0) + 1 }));
      setHolder(null);
      soundCue("blockparty.place");
      if (complete(next)) {
        lockIn(next);
      }
      return true;
    },
  });

  /** The holder's buttons: a quarter turn, or a flip (the tray's tap and double tap, one button each). */
  const poseHeld = useCallback(
    (kind: "turn" | "flip") => {
      if (locked || holder === null) return;
      releaseHeld(false);
      setPose((current) => {
        const turned = tapPose(current[holder] ?? { rot: 0, flip: false }, false);
        return { ...current, [holder]: kind === "turn" ? turned : tapPose(turned, true) };
      });
      setTurned((t) => ({ piece: holder, kind, n: (t?.n ?? 0) + 1 }));
      soundCue(kind === "turn" ? "blockparty.turn" : "blockparty.flip");
    },
    [locked, holder, releaseHeld],
  );

  /** Undo (blockRev 4): the board before the last change, the move given back. */
  const undo = useCallback(() => {
    if (locked || connectors || history.length === 0) return;
    setPlaced(history[history.length - 1]!);
    setHistory((current) => current.slice(0, -1));
    setMoves(moveHistory[moveHistory.length - 1] ?? 0);
    setMoveHistory((current) => current.slice(0, -1));
    setDrop(null);
    soundCue("blockparty.undo");
  }, [locked, history, moveHistory]);
  /** Reset (blockRev 4): every piece back to the tray; Undo brings the board back. */
  const reset = useCallback(() => {
    if (locked || placedRef.current.length === 0) return;
    commit([]);
    setHolder(null);
    setDrop(null);
    soundCue("blockparty.reset");
  }, [locked, commit]);

  // Desktop keys (blockRev 4): Z or Backspace = Undo, R = Reset.
  useGameKeys((kind, key, event) => {
    const used = key === "z" || key === "Backspace" || key === "r";
    if (!used || kind !== "down" || event.repeat) return used;
    if (key === "r") reset();
    else undo();
    return true;
  }, overhaul);

  // One placement per piece is par.
  const par = geo.pieces.length;
  // The December 2026 look (docs/build-dec-2026/): blockRev 5's live round. Older stamps and the demos keep theirs.
  const look = Boolean(connectors) && inFrame;
  const clock = useFinishClock("blockparty", TESSELLATE_FINISH_MS);
  const { counter, figureShown } = usePatternCounter({ value: moves, label: "Moves", of: par, unit: "par", ...(moves > (connectors ? 0 : par) ? { tone: "warn" as const } : {}),
    // blockRev 5: the clashing drops, against no par.
    ...(connectors ? { label: "Clashes", of: undefined, unit: undefined } : {}) } as FrameFigure, !look);
  const joinsNow = connectors ? joinState(connectors, placed, puzzle.blockers, geo) : null;
  const boardJoins = connectors && joinsNow ? { on: boardConnectors(connectors, placed, geo), clashing: new Set(joinsNow.clashes.map((k) => k.id)), joined: joinsNow.joined } : null;

  useLayoutEffect(() => {
    setFramed(Boolean(layoutRef.current?.closest('[data-round-layout][data-frame="puzzle"]')));
  }, []);
  // Development only (scripts/shots/puzzle-frame-shots.ts): the finish frames set the board up from the deal's private
  // half: the solution for the win, all but its last three pieces for the loss.
  useEffect(() => {
    if (!import.meta.env?.DEV || typeof window === "undefined") return;
    const w = window as unknown as { __duelzFinishSetup?: (kind: string, priv: { solution?: BlockPlacement[] } | null) => void };
    w.__duelzFinishSetup = (kind, priv) => {
      const sol = priv?.solution ?? [];
      const next = kind === "win" ? sol : sol.slice(0, Math.max(0, sol.length - 3));
      setPlaced(next);
      setMoves(next.length);
    };
    // The looks build's own frames (scripts/shots/pattern-a-looks.ts): a board part way, one piece short, or full.
    const wl = window as unknown as { __joulzLook?: (scene: string, full: { solution?: BlockPlacement[] }) => void };
    wl.__joulzLook = (scene, full) => {
      const sol = full.solution ?? [];
      const part = sol.length > 4 ? Math.ceil(sol.length * 0.55) : 2;
      const next = sol.slice(0, scene === "solved" ? sol.length : scene === "near" ? sol.length - 1 : part);
      setPlaced(next);
      if (scene === "mid") setHolder(sol[part]!.piece);
      setPose(Object.fromEntries(sol.map((p) => [p.piece, { rot: (p.pose ?? 0) & 3, flip: (p.pose ?? 0) > 3 }])));
    };
    return () => {
      delete w.__duelzFinishSetup;
      delete wl.__joulzLook;
    };
  }, []);
  // A new board on the same screen starts with no finish on it.
  const boardKey = `${n}:${puzzle.blockers.join(",")}`;
  useEffect(() => setFinish(null), [boardKey]);

  /*
   * The round's in-world finishes (the Pattern redesign, 14 Dec 2026; gallery round 3), played by the frame from the
   * verdict and the buzzer. Display only: the clock never stops and nothing here touches a move. Each returns how long
   * it runs; under reduced motion one short fade to the finished state.
   */
  const finishCount = useRef(0);
  const placedOrderRef = useRef(placed);
  placedOrderRef.current = placed;
  // The look's own finish is the shared round end's (`clock`).
  useBoardFinish(look ? {} : {
    win: ({ reduced }) => {
      const list = placedOrderRef.current;
      const last = reduced ? [] : list.slice(-BP_FINISH_DROPS);
      const plan = blockWinPlan(last.length);
      setFinish({
        kind: "win",
        n: ++finishCount.current,
        drops: last.map((p, k) => ({ piece: p.piece, cells: p.cells, atMs: plan.landAt[k]! })),
        sweepAt: plan.sweepAt,
      });
      const board = boardRef.current;
      // Each comes down from just above its squares (bp-finish-fall, on its own group) and locks in with a flash.
      last.forEach((_, k) => {
        window.setTimeout(() => soundCue("blockparty.lockIn"), plan.landAt[k]!);
      });
      window.setTimeout(() => {
        soundCue("blockparty.finish");
        gameFx("win", board?.querySelector("[data-bp-burst]") ?? null, { silent: true, noHaptic: true });
      }, plan.sweepAt);
      return reduced ? BOARD_FINISH_REDUCED_MS : plan.total;
    },
    loss: ({ reduced }) => {
      const gaps = blockGaps(geo.cells, puzzle.blockers, placedOrderRef.current);
      setFinish({ kind: "loss", n: ++finishCount.current, gaps });
      soundCue("blockparty.gapsLeft");
      return reduced ? BOARD_FINISH_REDUCED_MS : BP_FINISH_LOSS_MS;
    },
  });

  /** A tray piece's studs and sockets, in the pose the tray shows. */
  const posedFor = (piece: number) => {
    const at = (held?.piece === piece ? held.pose : pose[piece]) ?? { rot: 0, flip: false };
    return posedConnectors(connectors ?? [], piece, at.rot, at.flip, geo);
  };
  const inTray = geo.pieces.map((_, piece) => piece).filter(
    (piece) => !placed.some((entry) => entry.piece === piece) && !(look && holder === piece),
  );
  const draggedPiece = drag.drag?.item.piece;
  // A tray piece under the finger, or gliding home after a refused drop (the tray stops clipping meanwhile).
  const trayCarrying = drag.drag?.item.from === "tray" || returning !== null;

  useBeforePaint(() => {
    const layout = layoutRef.current;
    const tray = trayRef.current;
    if (!layout || !tray) return;
    const read = () => {
      const layoutRect = layout.getBoundingClientRect();
      const trayRect = tray.getBoundingClientRect();
      // Unscaled CSS px. Inside a scale() transform (the intro-demo player) the rects
      // shrink with it, and sizing the tray from them shrank it again on every resize
      // until the pieces were a fraction of a pixel tall. Without a transform (practice,
      // rooms) the ratio is 1 up to offsetWidth's rounding and the rects are used as is.
      const ratio = layout.offsetWidth > 0 ? layoutRect.width / layout.offsetWidth : 1;
      const k = Math.abs(ratio - 1) > 0.02 ? ratio : 1;
      setLayoutSize(sameSize({ width: layoutRect.width / k, height: layoutRect.height / k }));
      setTraySize(sameSize({ width: trayRect.width / k, height: trayRect.height / k }));
      // The Undo / Reset row (blockRev 4) and its 8px gap leave the board's share.
      const actions = actionsRef.current;
      const h = actions ? actions.getBoundingClientRect().height / k + 8 : 0;
      setActionsH((current) => (Math.abs(current - h) < 0.5 ? current : h));
    };
    readSizes.current = read;
    read();
    const observer = new ResizeObserver(read);
    observer.observe(layout);
    observer.observe(tray);
    return () => {
      readSizes.current = null;
      observer.disconnect();
    };
  }, []);
  // The board takes what the tray leaves and the tray (flex-1) what the board leaves, so one
  // read settles over several renders. Re-read after each render, before paint, until the
  // sizes stop changing (16 Oct 2026, display only): the first painted frame is the final
  // layout instead of a short board that grows over the next frames. At most 8 passes a commit.
  const settlePasses = useRef(0);
  useBeforePaint(() => {
    if (settlePasses.current++ === 0) queueMicrotask(() => (settlePasses.current = 0));
    if (settlePasses.current <= 8) readSizes.current?.();
  });

  // Fit whole touch slots, not just the occupied squares. Re-evaluate when
  // pieces leave the tray, keeping the board fixed throughout a round.
  const sizes = inTray.map((piece) => offsetsSize(shownOffsetsFor(piece)));
  const widest = Math.max(1, ...sizes.map((size) => size.cols));
  const tallest = Math.max(1, ...sizes.map((size) => size.rows));
  const shelfFit = (perRow: number) => {
    const rowsN = Math.max(1, Math.ceil(inTray.length / perRow));
    const width = (traySize.width - 14) / perRow;
    const height = (traySize.height - 20) / rowsN;
    const cell = Math.min((width - 5) / widest, (height - 4) / tallest);
    return { perRow, rowsN, cell, target: Math.min(width, height) };
  };
  const shelfPick = inFrame
    ? [1, 2, 3, 4, 5, 6, 7]
        .filter((n) => n <= Math.max(1, inTray.length))
        .map(shelfFit)
        .sort((a, b) => Math.min(44, b.target) - Math.min(44, a.target) || b.cell - a.cell || b.target - a.target)[0]
    : null;
  const trayCols = shelfPick?.perRow ?? (geo.pieces.length > 9 ? 4 : 3);
  const trayRows = useMemo(() => {
    const rows: number[][] = [];
    for (let index = 0; index < inTray.length; index += trayCols)
      rows.push(inTray.slice(index, index + trayCols));
    return rows;
  }, [inTray, trayCols]);
  const trayHeightUnits = trayRows.reduce(
    (sum, row) => Math.max(...row.map((piece) => offsetsSize(shownOffsetsFor(piece)).rows), 1) + sum,
    0,
  );
  const trayWidthUnits = Math.max(
    ...trayRows.map((row) =>
      row.reduce((sum, piece) => sum + offsetsSize(shownOffsetsFor(piece)).cols, 0),
    ),
    1,
  );
  const trayCellCapacity = Math.max(
    1,
    Math.min(
      (traySize.height - 20 - (inFrame ? BP_SHELF_LIP : 0) - Math.max(0, trayRows.length - 1) * 4) / trayHeightUnits,
      (traySize.width - 20 - 8) / trayWidthUnits,
      // The tray's three columns are equal: the widest piece fits its own column, never over a neighbour
      // (Pattern overhaul; display only).
      (traySize.width - 20 - 8) / trayCols / Math.max(1, ...inTray.map((piece) => offsetsSize(shownOffsetsFor(piece)).cols)),
    ),
  );
  // The board and the tray settle against each other (see useBeforePaint above); in the frame the HUD
  // row (16px + an 8px gap) is not drawn, so its 24px leave the reserve, which keeps the same balance.
  const shelfMin = geo.pieces.length > 9 ? 146 : 112;
  const fill = inFrame ? layoutSize.width + 4 : layoutSize.width;
  const tall = inFrame
    ? layoutSize.height - actionsH - shelfMin - 12
    : layoutSize.height - traySize.height - actionsH - 28;
  const frameSize = Math.max(0, Math.min(fill, tall));
  const rim = inFrame ? BP_RIM : 0;
  const boardSize = Math.max(0, frameSize - 2 * rim);
  const boardCell = boardSize / n;
  const shelf = shelfPick ? { ...shelfPick, cell: Math.max(1, Math.min(shelfPick.cell, boardCell * 0.78)) } : null;
  const trayCell = shelf ? shelf.cell : Math.min(boardCell * 0.92, trayCellCapacity);

  const ghostArt = ghost && draggedPiece !== undefined ? (
    <>
      {ghost.cells.map((cell) => (
        <div
          key={`ghost-${cell}`}
          aria-hidden="true"
          className={`bp-ghost pointer-events-none absolute border-2 border-dashed ${
            ghost.legal && !(connectors && ghost.joins?.clashing.has(draggedPiece)) ? "border-current" : "bp-ghost--blocked border-warn/70 bg-warn/10"
          }`}
          style={{
            left: pct(cell % n, n),
            top: pct(Math.floor(cell / n), n),
            width: pct(1, n),
            height: pct(1, n),
            color: ghost.legal ? pieceColour(draggedPiece) : undefined,
          }}
        />
      ))}
      {ghost.joins?.clashes.length ? (
        <JoinArt
          joins={ghost.joins.clashes.map((k) => ({ ...k, r: Math.floor(k.cell / n), c: k.cell % n }))}
          rows={n}
          cols={n}
          clashing={new Set(ghost.joins.clashes.map((k) => k.id))}
        />
      ) : null}
    </>
  ) : null;
  /** Placed pieces can be picked back up. */
  const grabs = placed.map((placement) => {
    const minRow = Math.min(...placement.cells.map((cell) => Math.floor(cell / n)));
    const minCol = Math.min(...placement.cells.map((cell) => cell % n));
    return placement.cells.map((cell) => (
      <div
        key={`grab-${placement.piece}-${cell}`}
        onPointerDown={drag.start({
          piece: placement.piece,
          from: "board",
          grabR: Math.floor(cell / n) - minRow,
          grabC: (cell % n) - minCol,
        })}
        className="absolute"
        style={{
          left: pct(cell % n, n),
          top: pct(Math.floor(cell / n), n),
          width: pct(1, n),
          height: pct(1, n),
          touchAction: "none",
        }}
      />
    ));
  });

  if (look) {
    // The board runs edge to edge (3px a side); the pieces stand under it at up to 0.12 of its width a square.
    const trayMin = geo.pieces.length > 9 ? 132 : 104;
    const { cell: square, width: boardW } = squareBoard(
      n,
      n,
      { width: layoutSize.width + 18, height: layoutSize.height - LOOK_ACTIONS_H - trayMin },
      Infinity,
    );
    const heldCell = Math.min(square * 0.83, boardW * 0.125);
    const flow = trayFlow(
      inTray.map((piece) => ({ piece, offsets: shownOffsetsFor(piece) })),
      layoutSize.width + 6,
      layoutSize.height - boardW - LOOK_ACTIONS_H - 16,
      Math.min(boardW * 0.12, square * 0.96),
    );
    const ending = clock?.outcome.result;
    const lifting = drag.drag !== null && Math.abs(drag.drag.dx) + Math.abs(drag.drag.dy) >= 8;
    const looseDragged = draggedPiece !== undefined && drag.drag?.item.from === "tray" ? draggedPiece : undefined;
    const loose = (piece: number, cell: number, slot: { className: string; style?: React.CSSProperties }) => {
      const dragInfo = looseDragged === piece ? drag.drag : null;
      const offsets = shownOffsetsFor(piece);
      const { rows, cols } = offsetsSize(offsets);
      return (
        <div
          key={piece}
          data-bp-tray-piece={piece}
          aria-label={`Piece ${piece + 1}`}
          className={slot.className}
          style={{ ...slot.style, zIndex: returning === piece || dragInfo ? 30 : undefined }}
          onPointerDown={(event) => {
            // A direct hit keeps its exact grab cell. In a gap, choose the nearest square of this piece.
            if (event.defaultPrevented) return;
            const box = event.currentTarget.querySelector("[data-bp-move]")!.getBoundingClientRect();
            const x = (event.clientX - box.left) / cell - 0.5;
            const y = (event.clientY - box.top) / cell - 0.5;
            const distance = ([r, c]: [number, number]) => (r - y) ** 2 + (c - x) ** 2;
            const [grabR, grabC] = offsets.reduce((a, b) => (distance(a) <= distance(b) ? a : b));
            drag.start({ piece, from: "tray", grabR, grabC })(event);
          }}
        >
          <div
            data-bp-move=""
            data-bp-dragging={dragInfo ? "" : undefined}
            style={
              dragInfo
                ? {
                    ...liftStyle(dragInfo.dx, dragInfo.dy, reduced),
                    boxShadow: undefined,
                    width: cols * cell,
                    height: rows * cell,
                    // The square under the finger stays under it as the piece grows to the board's size.
                    transformOrigin: `${((dragInfo.item as DragItem).grabC + 0.5) * cell}px ${((dragInfo.item as DragItem).grabR + 0.5) * cell}px`,
                    transform: `translate3d(${dragInfo.dx}px, ${dragInfo.dy}px, 0) scale(${lifting ? square / cell : 1})`,
                  }
                : { touchAction: "none" }
            }
          >
            <div data-bp-lift="" className="bp-lift">
              <PieceGlyph
                key={turned?.piece === piece ? `t${turned.n}` : "rest"}
                turn={turned?.piece === piece ? turned.kind : undefined}
                offsets={offsets}
                piece={piece}
                cell={cell}
                joins={posedFor(piece)}
                onCellPointerDown={(event, grabR, grabC) => drag.start({ piece, from: "tray", grabR, grabC })(event)}
              />
            </div>
          </div>
        </div>
      );
    };
    const putBack = (event: React.PointerEvent) => {
      if (!event.defaultPrevented && !locked) setHolder(null);
    };
    return (
      <div ref={layoutRef} data-stage-column="0" data-polish="blockparty" data-bp-look="dec24" data-tess-ending={ending} className="block-party-stage flex min-h-0 flex-1 flex-col" style={{ "--bp-shelf-cell": `${flow.cell}px` } as React.CSSProperties}>
        <PlayCount>
          <span>
            Pieces {placed.length} / {geo.pieces.length}
          </span>
        </PlayCount>
        {counter}
        <div data-game-arena="fixed" className="flex shrink-0 justify-center">
          <div data-bp-frame="" className="bp-frame" style={{ width: boardW, height: boardW }} data-bp-finish={clock ? undefined : finish?.kind} onPointerDown={putBack}>
            <BlockBoard
              blockers={puzzle.blockers}
              placements={placed}
              boardRef={boardRef}
              size={boardW}
              cols={n}
              flash={clock ? null : drop}
              celebrate={celebrating && !framed}
              finish={clock ? null : finish}
              lit={{ cell: square, jewel: true }}
              joins={ending === "win" && boardJoins ? { ...boardJoins, on: boardJoins.on.filter((k) => !k.stud) } : boardJoins}
            >
              <span data-bp-burst="" aria-hidden="true" className="bp-burst" />
              {ghostArt}
              {grabs}
              {ending === "win" ? <TessellateWin clock={clock!} placements={placed} blockers={puzzle.blockers} studs={(boardJoins?.on ?? []).filter((k) => k.stud)} n={n} cell={square} /> : null}
              {ending === "loss" ? <TessellateLoss clock={clock!} gaps={blockGaps(geo.cells, puzzle.blockers, placed)} blockers={puzzle.blockers} n={n} /> : null}
            </BlockBoard>
            {holder !== null && !ending && !placed.some((p) => p.piece === holder) ? (
              <div className="tess-holder" data-lifting={looseDragged === holder && lifting ? "" : undefined}>
                <LookButton aria-label="Turn the piece" disabled={locked} onPointerDown={(e) => e.stopPropagation()} onClick={() => poseHeld("turn")} data-testid="blockparty-turn">
                  <LookIcon name="turn" size={33} />
                </LookButton>
                <BlockLitContext.Provider value={{ cell: heldCell, shelf: true, jewel: true }}>
                  <BlockArtDefs>{loose(holder, heldCell, { className: "tess-panel" })}</BlockArtDefs>
                </BlockLitContext.Provider>
                <LookButton aria-label="Flip the piece" disabled={locked} onPointerDown={(e) => e.stopPropagation()} onClick={() => poseHeld("flip")} data-testid="blockparty-flip">
                  <LookIcon name="mirror" size={36} />
                </LookButton>
              </div>
            ) : null}
          </div>
        </div>
        <div ref={trayRef} data-game-controls="tray" data-bp-carrying={trayCarrying ? "" : undefined} className="block-party-tray relative" onPointerDown={putBack}>
          {ending === "loss" ? (
            <div className="look-finish tess-loose" style={clock!.style}>
              <span data-fx="" className="tess-loose-glow" />
              <span data-fx="" className="tess-loose-dark" />
            </div>
          ) : null}
          {inTray.length === 0 ? <span className="sr-only">All pieces placed</span> : null}
          {ending === "win" ? <TessellateGems clock={clock!} pieces={placed.map((p) => p.piece)} /> : null}
          <BlockLitContext.Provider value={{ cell: flow.cell, shelf: true, jewel: true }}>
            <BlockArtDefs>
              {flow.rows.map((row) => (
                <div key={row[0]} className="tess-row relative">
                  {row.map((piece) => loose(piece, flow.cell, { className: "tess-slot", style: { paddingInline: TRAY_GAP_X / 2 } }))}
                </div>
              ))}
            </BlockArtDefs>
          </BlockLitContext.Provider>
        </div>
        <LookActions rowRef={actionsRef} className="tess-actions">
          <LookButton data-wide="" data-puzzle-label="" onClick={reset} disabled={locked || placed.length === 0} data-testid="blockparty-reset">
            Reset
          </LookButton>
        </LookActions>
      </div>
    );
  }

  return (
    <div ref={layoutRef} data-stage-column="2" data-polish="blockparty" data-bp-look={inFrame ? "dec14" : undefined} className="block-party-stage flex min-h-0 flex-1 flex-col gap-2" style={inFrame ? ({ "--bp-shelf-cell": `${trayCell}px` } as React.CSSProperties) : undefined}>
      {counter}
      {inFrame ? null : (
        <div className="flex shrink-0 items-center justify-between font-mono text-xs uppercase tracking-widest text-muted-foreground">
          <span>
            covered <span className="text-primary">{covered}</span> / {geo.free}
          </span>
          <span className="text-[10px]">tap: turn · double tap: flip</span>
        </div>
      )}

      <div data-game-arena="fixed" className="flex shrink-0 justify-center">
        <div data-bp-frame="" className="bp-frame" style={{ width: frameSize, height: frameSize, padding: rim, ...(finish?.kind === "win" ? { "--bp-hold-at": `${finish.sweepAt + BP_FINISH_SWEEP_MS - 120}ms` } : {}) } as React.CSSProperties} data-bp-finish={inFrame ? finish?.kind : undefined}>
        <BlockBoard
          blockers={puzzle.blockers}
          placements={placed}
          boardRef={boardRef}
          size={boardSize}
          cols={n}
          flash={drop}
          celebrate={celebrating && !framed}
          finish={finish}
          lit={inFrame ? { cell: boardCell } : null}
          joins={boardJoins}
        >
          {/* Where the win's sparks start (the kit's win on an element of no size of its own: the board's box). */}
          <span data-bp-burst="" aria-hidden="true" className="bp-burst" />
          {ghostArt}
          {grabs}
        </BlockBoard>
        </div>
      </div>

      {/* Tray: every remaining piece, at a reduced scale. While a tray piece is under the finger or gliding home
          (stage 2) the tray stops clipping, so the lifted piece is seen over the board, not cut off at the tray's top. */}
      <div
        ref={trayRef}
        data-game-controls="tray"
        data-bp-carrying={trayCarrying ? "" : undefined}
        data-bp-finish={finish?.kind}
        style={
          shelf
            ? {
                // Keep the board in place even on the last drop (empty grid).
                flex: "1 1 0",
                minHeight: shelfMin,
                gridTemplateRows: `repeat(${shelf.rowsN}, minmax(0, 1fr))`,
                gridTemplateColumns: `repeat(${trayCols}, minmax(0, 1fr))`,
              }
            : undefined
        }
        className={`block-party-tray grid min-h-0 flex-1 ${shelf ? "bp-shelf justify-items-center" : trayCols === 4 ? "grid-cols-4" : "grid-cols-3"} content-center items-center gap-x-1 gap-y-1 ${trayCarrying ? "overflow-visible" : "overflow-hidden"} rounded-xl px-2.5 py-2.5`}
      >
        {inTray.length === 0 && shelf ? (
          <span className="sr-only">All pieces placed</span>
        ) : inTray.length === 0 ? (
          <p className={`${trayCols === 4 ? "col-span-4" : "col-span-3"} text-center font-mono text-xs uppercase tracking-widest text-primary`}>
            board full
          </p>
        ) : (
          <BlockLitContext.Provider value={shelf ? { cell: trayCell, shelf: true } : null}>
          <BlockArtDefs>
          {inTray.map((piece) => {
            const dragging = drag.drag?.item.piece === piece && drag.drag.item.from === "tray";
            const dragInfo = dragging ? drag.drag : null;
            const offsets = shownOffsetsFor(piece);
            const { rows, cols } = offsetsSize(offsets);
            const pieceCell = shelf
              ? Math.max(1, Math.min(trayCell * 1.35, boardCell * 0.78, ((traySize.width - 14) / trayCols - 5) / cols, ((traySize.height - 20) / shelf.rowsN - 4) / rows))
              : trayCell;
            return (
              <div
                key={piece}
                data-bp-tray-piece={piece}
                className="relative flex min-h-0 items-center justify-center"
                // A piece gliding home after a refused drop stays above its neighbours on the way (stage 2).
                style={{ minWidth: cols * pieceCell, minHeight: rows * pieceCell, zIndex: returning === piece ? 30 : undefined }}
                onPointerDown={shelf ? (event) => {
                  // A direct hit keeps its exact grab cell. In a gap, choose
                  // the nearest occupied cell of this piece, never a neighbour.
                  if (event.defaultPrevented) return;
                  const box = event.currentTarget.getBoundingClientRect();
                  const x = (event.clientX - box.left - box.width / 2) / pieceCell + (cols - 1) / 2;
                  const y = (event.clientY - box.top - box.height / 2) / pieceCell + (rows - 1) / 2;
                  const distance = ([r, c]: [number, number]) => (r - y) ** 2 + (c - x) ** 2;
                  const [grabR, grabC] = offsets.reduce((a, b) => distance(a) <= distance(b) ? a : b);
                  drag.start({ piece, from: "tray", grabR, grabC })(event);
                } : undefined}
                aria-label={`Piece ${piece + 1}`}
              >
                <div
                  data-bp-move=""
                  data-bp-dragging={dragInfo ? "" : undefined}
                  style={
                    dragInfo
                      ? {
                          ...liftStyle(dragInfo.dx, dragInfo.dy, reduced),
                          boxShadow: undefined,
                          // The rise under the finger is the kit's pick-up on the lift wrapper below (stage 2).
                          transform: `translate3d(${dragInfo.dx}px, ${dragInfo.dy}px, 0) scale(${boardCell / pieceCell})`,
                        }
                      : { touchAction: "none" }
                  }
                >
                  <div data-bp-lift="" className="bp-lift">
                  <PieceGlyph
                    key={turned?.piece === piece ? `t${turned.n}` : "rest"}
                    turn={turned?.piece === piece ? turned.kind : undefined}
                    offsets={offsets}
                    piece={piece}
                    cell={pieceCell}
                    joins={connectors ? posedFor(piece) : undefined}
                    onCellPointerDown={(event, grabR, grabC) =>
                      drag.start({ piece, from: "tray", grabR, grabC })(event)
                    }
                  />
                  </div>
                </div>
              </div>
            );
          })}
          </BlockArtDefs>
          </BlockLitContext.Provider>
        )}
      </div>

      {overhaul ? (
        <div ref={actionsRef} data-game-controls="actions" className="bp-actions shrink-0">
          {connectors ? null : <Button variant="secondary" size={44} onClick={undo} disabled={locked || history.length === 0} data-testid="blockparty-undo">
            Undo
          </Button>}
          {/* Where the frame has no room for the big figure (a short phone), it stands between Undo and Reset (live
              rounds only: an intro demo keeps today's buttons, so its recorded touches land as before). */}
          {figureShown || !inFrame ? null : (
            connectors ? (
              <span className="bp-figure" data-figure-twin="" data-tone={moves > 0 ? "warn" : undefined} aria-label={`Clashes ${moves}`}>
                <b>{moves}</b>
                <span>{moves === 1 ? "clash" : "clashes"}</span>
              </span>
            ) :
            <span className="bp-figure" data-figure-twin="" data-tone={moves > par ? "warn" : undefined} aria-label={`Moves ${moves} of par ${par}`}>
              <b>{moves}</b>
              <span>/ {par} par</span>
            </span>
          )}
          <Button variant="secondary" size={44} onClick={reset} disabled={locked || placed.length === 0} data-testid="blockparty-reset">
            Reset{connectors ? <small className="text-[11px] font-semibold opacity-80" data-control-cost="free">free</small> : null}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
