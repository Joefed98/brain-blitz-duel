import { gameDisplayName } from "@/lib/duel/gameNames";
import { solutionProgress } from "@/lib/duel/progressFigures";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type SVGProps } from "react";

import { BridgesBoard, ISLE_R } from "@/components/puzzles/bridges/IslandBoard";
import { IslandLinkBox } from "@/components/puzzles/bridges/IslandLinkBox";
import type { IslandFinishState } from "@/components/puzzles/bridges/IslandFinish";
import { PlayActions, PlayButton, PlayCount } from "@/components/frame/Placement";
import { bridgesLine } from "@/components/puzzles/looksA/lines";
import { useLookFinish } from "@/components/puzzles/looksA/play";
import "@/polish-logic/bridges.css";
import { useGameKeys } from "@/lib/desktop";
import { useShownState, useShownValue, useStageState } from "@/lib/duel/stageState";
import {
  bridgePairs,
  bridgesSolvedCounts,
  crossingTable,
  decodeBridges,
  encodeBridges,
  islandDegrees,
  reefsOver,
  reefTable,
  type BridgePair,
} from "@/lib/duel/bridges";
import { BRIDGES_SIZE, BRIDGES_TIME_MS, type BridgesIsland, type BridgesPuzzleData, type BridgesReef } from "@/lib/duel/types";
import { playCorrect } from "@/lib/sound";
import { puzzleReject } from "@/lib/fx/puzzleReject";

import { soundCue } from "@/lib/fx/soundCues";
import { gameFx } from "@/lib/fx/kit";
import { LogicReveal, extraCount } from "./logic2Reveal";
import { prefersReducedMotion } from "@/lib/motion";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

export { BridgesBoard };

/** Touch is judged in units of a hundred a cell, whatever the cell's px across and down. */
const CELL = 100;
/** A tap on a bridge may slide this far (client px), or a quarter of a square where that is more. */
const BRIDGE_TAP_PX = 16;
/** The islands' hit radius (the drag and bridge-tap tests read it). */
const RADIUS = 36;
function centre(size: number, cell: number): [number, number] {
  return [(cell % size) * CELL + CELL / 2, Math.floor(cell / size) * CELL + CELL / 2];
}

/** Fixed intro example: a 7 × 7 board with its solved bridges (generateBridges(20261101)'s board). */
const EXAMPLE_ISLANDS: BridgesIsland[] = [
  { cell: 6, n: 1 }, { cell: 8, n: 4 }, { cell: 12, n: 2 }, { cell: 22, n: 5 }, { cell: 25, n: 5 }, { cell: 27, n: 5 },
  { cell: 37, n: 1 }, { cell: 39, n: 3 }, { cell: 41, n: 2 }, { cell: 43, n: 3 }, { cell: 47, n: 1 },
];
const EXAMPLE_COUNTS = [1, 2, 2, 0, 1, 2, 2, 2, 2, 1, 0, 1];

function IntroExample() {
  return (
    <div className="logic-glass-frame bridges-frame" data-il-room="" style={{ width: 164, height: 164 }}>
      <BridgesBoard size={BRIDGES_SIZE} islands={EXAMPLE_ISLANDS} counts={EXAMPLE_COUNTS} small />
    </div>
  );
}

/**
 * Development only (the review frames): a finished board for the deal from its public half, by a plain search over
 * the pairs (each 0, 1 or 2; no island over its number; no crossing), checked with the shared rules. Null when none
 * turns up within the search's budget.
 */
function solveForShots(islands: readonly BridgesIsland[], pairs: readonly BridgePair[], crosses: readonly number[][], reefs: { size: number; list: readonly BridgesReef[] | undefined }): number[] | null {
  const counts = new Array<number>(pairs.length).fill(0);
  const deg = new Array<number>(islands.length).fill(0);
  const lastPair = islands.map((_, i) => pairs.reduce((m, p, j) => (p.a === i || p.b === i ? j : m), -1));
  let budget = 2_000_000;
  const go = (j: number): boolean => {
    if (--budget < 0) return false;
    if (j === pairs.length) return bridgesSolvedCounts(islands, pairs, counts, reefs);
    const p = pairs[j]!;
    for (const k of [2, 1, 0]) {
      if (deg[p.a]! + k > islands[p.a]!.n || deg[p.b]! + k > islands[p.b]!.n) continue;
      if (k && crosses[j]!.some((c) => c < j && counts[c]! > 0)) continue;
      counts[j] = k;
      deg[p.a]! += k;
      deg[p.b]! += k;
      const closed = [p.a, p.b].every((i) => lastPair[i] !== j || deg[i] === islands[i]!.n);
      if (closed && go(j + 1)) return true;
      deg[p.a]! -= k;
      deg[p.b]! -= k;
      counts[j] = 0;
    }
    return false;
  };
  return go(0) ? counts.slice() : null;
}

/** The count's row above the board, and how far the finish's light runs on behind the buttons. */
const COUNT_ROW = 36;
const FOOT_ROOM = 72;

/** The room between the count and the buttons. */
function useRoom(arena: React.RefObject<HTMLDivElement | null>) {
  const [room, setRoom] = useState({ w: 382, h: 688 });
  useLayoutEffect(() => {
    const el = arena.current;
    if (!el) return;
    const measure = () => {
      const next = { w: Math.max(200, el.clientWidth), h: Math.max(200, el.clientHeight) };
      setRoom((r) => (r.w === next.w && r.h === next.h ? r : next));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [arena]);
  return room;
}

/**
 * The sea fills the screen: the islands run from side to side, and from just under the count to just over the buttons.
 * On a wide screen the cells stay square and the board stands in the middle.
 */
function boardFit({ w, h }: { w: number; h: number }, size: number) {
  const px = Math.min(w / size, (h - 16) / size);
  const r = px * ISLE_R;
  const py = (h - 16 - 2 * r) / Math.max(1, size - 1);
  return { px, py, left: (w - px * size) / 2, top: 4 + r - py / 2 };
}

interface Drag {
  island: number;
  x: number;
  y: number;
  pair: number | null;
  /** True once the drag has gone far enough along the pair to count. */
  reached: boolean;
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const data: BridgesPuzzleData | null = puzzle.type === "bridges" ? puzzle : null;
  const size = data?.size ?? BRIDGES_SIZE;
  const islands = useMemo(() => data?.islands ?? [], [data]);
  const pairs = useMemo(() => bridgePairs(islands, size), [islands, size]);
  const crosses = useMemo(() => crossingTable(pairs), [pairs]);
  const reefs = data?.reefs;
  const reefPairs = useMemo(() => reefTable(pairs, islands, size, reefs ?? []), [pairs, islands, size, reefs]);
  const [counts, setCounts] = useStageState<number[]>(stateKey ?? "bridges", "bridgesCounts", () => []);
  const current = useMemo(() => decodeBridges(encodeBridges(counts), pairs.length), [counts, pairs.length]);
  const encoded = encodeBridges(current);
  const solved = data !== null && islands.length > 0 && bridgesSolvedCounts(islands, pairs, current, { size, list: data.reefs });
  const submitted = useRef(false);
  const svg = useRef<SVGSVGElement | null>(null);
  const drag = useRef<Drag | null>(null);
  /** The bridge just built (its planks draw in from island to island), keyed so a rebuild draws again. */
  const [justBuilt, setJustBuilt] = useState<{ pair: number; key: number } | null>(null);
  const metSeen = useRef<Set<number> | null>(null);
  const bridgeTap = useRef<{ bridge: number; x: number; y: number; slip: number } | null>(null);
  /** The finger that taps or drags: another one neither moves it nor lets it go. */
  const finger = useRef<number | null>(null);
  const [preview, setPreview] = useShownState<number | null>(stateKey, "preview", null);
  /** Boards before each change (a built or removed bridge, a reset), newest last; device memory only. */
  const [history, setHistory] = useState<number[][]>([]);
  const deg = islandDegrees(islands, pairs, current);
  const done = islands.filter((isl, i) => deg[i] === isl.n).length;
  /** Lanes just taken away, drawn once more lifting off (display only). */
  const [ghost, setGhost] = useState<{ pair: number; lanes: number[]; key: number } | null>(null);
  /** A bridge refused for crossing another, flashed red where it would have gone. */
  const [refused, setRefused] = useState<{ pair: number; key: number } | null>(null);
  const end = useLookFinish("bridges");
  /** Changes made and still standing: Undo takes one back. Kept with the board, so a reload shows the same count. */
  const [moves, setMoves] = useStageState<number>(stateKey ?? "bridges", "bridgesMoves", () => 0);
  const arena = useRef<HTMLDivElement | null>(null);
  const room = useRoom(arena);
  const fit = boardFit(room, size);
  // The Logic overhaul's effects (15 Nov 2026, the effects kit): an island newly met pops (with a few sparks since the
  // redesign) as its sand turns gold.
  useEffect(() => {
    const met = new Set(islands.flatMap((isl, i) => (deg[i] === isl.n ? [i] : [])));
    const before = metSeen.current;
    metSeen.current = met;
    if (!before) return;
    const fresh = [...met].filter((i) => !before.has(i));
    if (!fresh.length) return;
    soundCue("bridges.islandMet");
    for (const i of fresh) gameFx("combo", svg.current?.querySelector(`[data-island="${i}"]`), { silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encoded]);

  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  // A bridge taken away lifts off the water and fades (script-driven, so it never rests hidden in CSS); none under
  // reduced motion (the ghost isn't drawn).
  useEffect(() => {
    if (!ghost) return;
    const el = svg.current?.querySelector<SVGGElement>("[data-bri-ghost]");
    el?.animate?.(
      [
        { opacity: 0.9, transform: "translate(0px, 0px)" },
        { opacity: 0, transform: "translate(0px, -8px)" },
      ],
      { duration: 240, easing: "ease-out", fill: "forwards" },
    );
    const timer = window.setTimeout(() => setGhost(null), 260);
    return () => window.clearTimeout(timer);
  }, [ghost]);
  useEffect(() => {
    if (!refused) return;
    const timer = window.setTimeout(() => setRefused(null), 420);
    return () => window.clearTimeout(timer);
  }, [refused]);

  // Development only (the review frames, scripts/shots/logic-redesign-shots.ts): the deal's answer on the board, worked
  // out from the public half by a small search, without sending it.
  useEffect(() => {
    if (!import.meta.env.DEV || !data) return;
    const w = window as unknown as { __duelzSolveForShots?: () => void };
    const solve = () => {
      const found = solveForShots(islands, pairs, crosses, { size, list: data.reefs });
      if (!found) return;
      submitted.current = true;
      setCounts(found);
    };
    w.__duelzSolveForShots = solve;
    return () => {
      if (w.__duelzSolveForShots === solve) delete w.__duelzSolveForShots;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, pairs, crosses]);

  useEffect(() => {
    if (!data || locked || submitted.current || !solved) return;
    submitted.current = true;
    playCorrect();
    onSubmit(encoded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encoded, locked, solved]);

  const active = !locked && data !== null && end === null;

  /** Pointer position in board units. */
  const toBoard = (clientX: number, clientY: number): [number, number] | null => {
    const el = svg.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return [((clientX - rect.left) / rect.width) * size * CELL, ((clientY - rect.top) / rect.height) * size * CELL];
  };

  /** The island under (or nearest within a cell of) a point. */
  const islandAt = (x: number, y: number): number | null => {
    let best: number | null = null;
    let bestD = CELL * 0.62;
    islands.forEach((isl, i) => {
      const [cx, cy] = centre(size, isl.cell);
      const d = Math.hypot(cx - x, cy - y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  };

  const track = (x: number, y: number) => {
    const d = drag.current;
    if (!d) return;
    const dx = x - d.x;
    const dy = y - d.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < CELL * 0.3) {
      d.pair = null;
      d.reached = false;
      setPreview(null);
      return;
    }
    const horizontal = Math.abs(dx) >= Math.abs(dy);
    const forward = horizontal ? dx > 0 : dy > 0;
    const pair = pairs.findIndex((p) => p.horizontal === horizontal && (forward ? p.a === d.island : p.b === d.island));
    if (pair < 0) {
      d.pair = null;
      d.reached = false;
      setPreview(null);
      return;
    }
    const p = pairs[pair]!;
    const other = p.a === d.island ? p.b : p.a;
    const [ox, oy] = centre(size, islands[other]!.cell);
    const [sx, sy] = centre(size, islands[d.island]!.cell);
    const full = horizontal ? Math.abs(ox - sx) : Math.abs(oy - sy);
    const along = horizontal ? Math.abs(x - sx) : Math.abs(y - sy);
    d.pair = pair;
    d.reached = along >= full / 2;
    setPreview(pair);
  };

  const commit = () => {
    const d = drag.current;
    drag.current = null;
    setPreview(null);
    // A drag that reached towards a pair but not halfway: the preview snaps back with a small rubber-band sound.
    if (d && d.pair !== null && !d.reached && active && !submitted.current) soundCue("bridges.snapBack");
    if (!d || d.pair === null || !d.reached || submitted.current || !active) return;
    const i = d.pair;
    const next = ((current[i] ?? 0) + 1) % 3;
    if ((current[i] ?? 0) === 0 && crosses[i]!.some((j) => (current[j] ?? 0) > 0)) {
      // Refused (it would cross a bridge): the would-be bridge flashes red and the board gives a small shake (the shared
      // rejection: its muted tone, no shake under reduced motion).
      setRefused((r) => ({ pair: i, key: (r?.key ?? 0) + 1 }));
      puzzleReject(svg.current?.parentElement ?? null);
      return;
    }
    if (overReef(i, next)) return;
    change(i, next);
  };

  /** bridgesRev 2: a plank past a reef's total is refused: that reef shakes and nothing changes (no cost). */
  const overReef = (i: number, next: number): boolean => {
    const over = reefsOver(reefPairs, reefs ?? [], current, i, next);
    if (!over.length) return false;
    setRefused((r) => ({ pair: i, key: (r?.key ?? 0) + 1 }));
    for (const r of over) puzzleReject(svg.current?.querySelector(`[data-reef="${r}"]`) ?? null);
    return true;
  };

  /** Lay, double or take away one pair's bridges: its sound, its small effect, then the new board. */
  const change = (i: number, next: number) => {
    const was = current[i] ?? 0;
    soundCue(next === 0 ? "bridges.remove" : next === 2 ? "bridges.double" : "bridges.build");
    setJustBuilt(next ? { pair: i, key: Date.now() } : null);
    if (next === 0 && was > 0 && !prefersReducedMotion()) setGhost((g) => ({ pair: i, lanes: was >= 2 ? [-6, 6] : [0], key: (g?.key ?? 0) + 1 }));
    // Both ends give a small press as the planks land on them (the kit's tap, silent: the cue above is the sound).
    const p = pairs[i];
    if (p && next) for (const end of [p.a, p.b]) gameFx("tap", svg.current?.querySelector(`[data-island="${end}"]`), { silent: true });
    setHistory((h) => [...h, current]);
    setMoves((n) => n + 1);
    setCounts(current.map((v, j) => (j === i ? next : v)));
  };

  /** The built bridge nearest a point (board units), within a third of a cell of its line; null for none. */
  const bridgeAt = (x: number, y: number): number | null => {
    let best: number | null = null;
    let bestD = CELL * 0.3;
    pairs.forEach((p, i) => {
      if ((current[i] ?? 0) === 0) return;
      const [x1, y1] = centre(size, islands[p.a]!.cell);
      const [x2, y2] = centre(size, islands[p.b]!.cell);
      const inside = p.horizontal ? x > Math.min(x1, x2) + RADIUS && x < Math.max(x1, x2) - RADIUS : y > Math.min(y1, y2) + RADIUS && y < Math.max(y1, y2) - RADIUS;
      if (!inside) return;
      const d = p.horizontal ? Math.abs(y - y1) : Math.abs(x - x1);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  };

  /** The Logic overhaul (15 Nov 2026): a tap on a bridge cycles it, one → two → none (a double can't cross anything new). */
  const cycleBridge = (i: number) => {
    if (!active || submitted.current) return;
    const next = ((current[i] ?? 0) + 1) % 3;
    if (!overReef(i, next)) change(i, next);
  };

  const built = current.some((v) => v > 0);
  const canUndo = useShownValue(stateKey, "undo", active && !submitted.current && history.length > 0);
  const canReset = active && !submitted.current && built;
  const undo = () => {
    if (!canUndo) return;
    soundCue("bridges.undo");
    drag.current = null;
    setPreview(null);
    setCounts(history[history.length - 1]!);
    setHistory((h) => h.slice(0, -1));
    setMoves((n) => Math.max(0, n - 1));
  };
  const reset = () => {
    if (!canReset) return;
    soundCue("bridges.reset");
    drag.current = null;
    setPreview(null);
    setHistory((h) => [...h, current]);
    setMoves((n) => n + 1);
    setCounts(current.map(() => 0));
  };

  // Desktop keys: Z or Backspace = Undo, R = Reset.
  useGameKeys((kind, key, event) => {
    const used = key === "z" || key === "Backspace" || key === "r";
    if (!used || kind !== "down" || event.repeat) return used;
    if (key === "r") reset();
    else undo();
    return true;
  });

  const handlers: SVGProps<SVGSVGElement> = active
    ? {
        style: { touchAction: "none", overscrollBehavior: "none" },
        onPointerDown: (event) => {
          const at = toBoard(event.clientX, event.clientY);
          if (!at) return;
          // Two quick thumbs: a tap on a bridge counts as the next finger lands; a bridge being drawn keeps its finger.
          if (finger.current !== null && finger.current !== event.pointerId) {
            if (drag.current && drag.current.pair !== null && !event.isPrimary) return;
            const tap = bridgeTap.current;
            bridgeTap.current = null;
            drag.current = null;
            setPreview(null);
            if (tap) cycleBridge(tap.bridge);
          }
          finger.current = event.pointerId;
          const island = islandAt(at[0], at[1]);
          if (island === null) {
            const bridge = bridgeAt(at[0], at[1]);
            if (bridge !== null) {
              event.preventDefault();
              const px = (event.currentTarget.getBoundingClientRect().width || 1) / size;
              bridgeTap.current = { bridge, x: event.clientX, y: event.clientY, slip: Math.max(BRIDGE_TAP_PX, px / 4) };
            }
            return;
          }
          event.preventDefault();
          try {
            event.currentTarget.setPointerCapture(event.pointerId);
          } catch {
            // Capture is a nicety; moves still arrive without it.
          }
          const [cx, cy] = centre(size, islands[island]!.cell);
          drag.current = { island, x: cx, y: cy, pair: null, reached: false };
        },
        onPointerMove: (event) => {
          if (finger.current !== event.pointerId) return;
          const tap = bridgeTap.current;
          if (tap) {
            if (Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > tap.slip) bridgeTap.current = null;
            return;
          }
          if (!drag.current) return;
          const at = toBoard(event.clientX, event.clientY);
          if (at) track(at[0], at[1]);
        },
        onPointerUp: (event) => {
          if (finger.current !== event.pointerId) return;
          finger.current = null;
          const tap = bridgeTap.current;
          bridgeTap.current = null;
          if (tap) return cycleBridge(tap.bridge);
          if (!drag.current) return;
          const at = toBoard(event.clientX, event.clientY);
          if (at) track(at[0], at[1]);
          commit();
        },
        onPointerCancel: (event) => {
          if (finger.current !== event.pointerId) return;
          finger.current = null;
          bridgeTap.current = null;
          drag.current = null;
          setPreview(null);
        },
      }
    : {};

  const finish: IslandFinishState | null = end ? { win: end.win, from: justBuilt?.pair ?? null, area: { x: -fit.left, y: -fit.top - COUNT_ROW, w: room.w, h: room.h + COUNT_ROW + FOOT_ROOM } } : null;

  if (!data) return null;

  const moveWords = `${moves} move${moves === 1 ? "" : "s"}`;
  return (
    <div data-logic-stage="bridges" data-look-a="bridges" data-end-lit={end ? "" : undefined} data-stage-column="" className="il-stage relative flex min-h-0 flex-1 flex-col" style={end?.style}>
      <PlayCount>{moveWords}</PlayCount>
      <div ref={arena} data-game-arena="logic" className="il-arena relative min-h-0 w-full flex-1">
        <div className="absolute" style={{ left: fit.left, top: fit.top, width: fit.px * size, height: fit.py * size }}>
          <BridgesBoard
            open
            size={size}
            islands={islands}
            counts={current}
            px={fit.px}
            py={fit.py}
            preview={preview}
            boardRef={svg}
            handlers={handlers}
            justBuilt={end ? null : justBuilt}
            ghost={ghost}
            refused={refused}
            finish={finish}
            reefs={reefs}
          />
        </div>
      </div>
      <PlayActions>
        <PlayButton tone="teal" className="la-btn" data-puzzle-label="" disabled={!canUndo} onClick={undo}>
          Undo
        </PlayButton>
        <PlayButton tone="teal" className="la-btn" data-puzzle-label="" disabled={!canReset} onClick={reset}>
          Reset
        </PlayButton>
      </PlayActions>
      <p className="sr-only" aria-live="polite">
        {`Islands ${done} of ${islands.length}`}
      </p>
    </div>
  );
}

/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "bridges") return null;
  // The reveal's "Islands met": islands with exactly their number of bridges.
  const pairs = bridgePairs(puzzle.islands, puzzle.size);
  const deg = islandDegrees(puzzle.islands, pairs, decodeBridges(answer, pairs.length));
  return count(puzzle.islands.filter((isl, i) => deg[i] === isl.n).length, puzzle.islands.length, "islands done", { one: "island done" });
}

function Reveal({ puzzle, myAnswer, myCorrect, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "bridges") return null;
  const pairs = bridgePairs(puzzle.islands, puzzle.size);
  const mine = decodeBridges(myAnswer ?? "", pairs.length);
  const hasSolution = Array.isArray(puzzle.solution) && puzzle.solution.length === pairs.length;
  const sol = hasSolution ? puzzle.solution! : [];
  let right = 0;
  let wrong = 0;
  let missed = 0;
  pairs.forEach((_, i) => {
    const k = mine[i] ?? 0;
    const want = sol[i] ?? 0;
    right += Math.min(k, want);
    wrong += Math.max(0, k - want);
    missed += Math.max(0, want - k);
  });
  const deg = islandDegrees(puzzle.islands, pairs, mine);
  const met = puzzle.islands.filter((isl, i) => deg[i] === isl.n).length;
  const board = (counts: readonly number[], compare: boolean) => (
    <div className="logic-glass-frame bridges-frame logic2-reveal-bridges" data-il-room="">
      <BridgesBoard size={puzzle.size} islands={puzzle.islands} counts={counts} compare={compare && hasSolution ? sol : undefined} reefs={puzzle.reefs} />
    </div>
  );
  const mistakes = extraCount(myExtra, "mistakes");
  return (
    <LogicReveal
      game="bridges"
      solved={myCorrect}
      hasSolution={hasSolution}
      yours={board(mine, true)}
      solution={board(sol, false)}
      tally={hasSolution ? { right, wrong, missed, unit: "bridges" } : null}
      facts={[
        ...(myCorrect ? [] : [{ label: "Islands met", value: `${met} of ${puzzle.islands.length}` }]),
        ...(mistakes !== null ? [{ label: "Mistakes", value: String(mistakes) }] : []),
      ]}
    />
  );
}

export const bridgesPuzzle: PuzzleDefinition = {
  key: "bridges",
  name: gameDisplayName("bridges"),
  category: "logic",
  timeLimitMs: BRIDGES_TIME_MS,
  revealMs: 8_000,
  generate: () => ({ type: "bridges", bridgesRev: 1, size: BRIDGES_SIZE, islands: [] }) satisfies BridgesPuzzleData,
  check: (answer, puzzle) => {
    if (puzzle.type !== "bridges") return false;
    const pairs = bridgePairs(puzzle.islands, puzzle.size);
    return bridgesSolvedCounts(puzzle.islands, pairs, decodeBridges(answer, pairs.length), { size: puzzle.size, list: puzzle.reefs });
  },
  revealHeading: "The solution",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({ finishMs: { win: 3_900, loss: 3_800 }, Box: IslandLinkBox, line: bridgesLine }),
};
