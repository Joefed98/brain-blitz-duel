/**
 * Integer Pyramid on `depthRev` 4 (docs/gameplay/games/numpyramid.md, pyramidPairs.ts): a pair of pyramids over their
 * stone trays, with the linked bricks marked in both. The stage keeps the round's log (stones set and put back, Undo,
 * Check) and draws what replaying it gives, the same replay the server grades. Drawn with Integer Pyramid's own stones.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";

import { useGoalProgress, useStageGoal } from "@/components/duel/GameFrame";
import { NoInstructions, PlayActions, PlayButton } from "@/components/frame/Placement";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { RevealBoards, RevealFacts, RevealView, useRevealBoard, type BoardMark, type RevealSide } from "@/components/puzzles/number/RevealParts";
import { soundCue } from "@/components/puzzles/numberPolish";
import { TAP_SLIP_PX } from "@/components/puzzles/touch";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { Button } from "@/components/ui/button";
import { useGameKeys } from "@/lib/desktop";
import { npIndex, npSeams, type NpSeam } from "@/lib/duel/numberPyramid";
import {
  npPairBoard,
  npPairCanCheck,
  npPairFits,
  npPairFlags,
  npPairFull,
  npPairValues,
  PYRAMID_PAIR_EACH,
  pyramidPairsRight,
  replayPyramidPairs,
  type NpPairBoard,
  type NpPairStones,
  type PyramidPairsPuzzle,
  type Side,
} from "@/lib/duel/pyramidPairs";
import { useStageState } from "@/lib/duel/stageState";
import { gameFx } from "@/lib/fx/kit";
import { wrongMoveFlash } from "@/lib/fx/gameToolkit";
import { useRoundEndRevealed } from "@/lib/roundEnd/moment";
import { inIntroDemo, useFinishClock, watchSize } from "@/components/puzzles/number/looks";
import { brickAt, Bricks, brickStates, firstHoles, PairPicture, pyramidScene, SceneOver, SceneUnder, Stone, Trays, zoomAt, type BrickState } from "@/components/puzzles/number/pyramidLook";
import { Pyramid } from "./numberPyramid";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";

const NO_TOUCH: CSSProperties = { touchAction: "none", userSelect: "none", WebkitUserSelect: "none" };
/** How long a passed pair stays up, in gold, before the next. */
const PASSED_MS = 1000;
const NOTE_MS = 1800;
/** A second tap this soon puts a stone back. */
const DOUBLE_TAP_MS = 350;
const TRAY_W = 44;
const TRAY_GAP = 3;
/** The tray's letter beside it. */
const TRAY_EDGE = 14;
/** A phone on its side: the trays stand beside the pyramids, this many stones wide. */
const SIDE_TRAY = 6;
const SIDE_TRAY_W = TRAY_EDGE + SIDE_TRAY * TRAY_W + (SIDE_TRAY - 1) * TRAY_GAP;
const GAP = 5;
/** The smaller pyramid's bricks against the enlarged one's. */
const SMALL = 0.68;

/** The status line, the buttons and the gaps round them. */
const FIXED_ROWS = 116;

const LETTER = ["A", "B"] as const;
/** A linked brick's mark: the tray its stone comes out of, or on one common tray the link's number. */
const linkMark = (board: NpPairBoard, i: number) => (board.stones[0]?.side === null ? String(i + 1) : LETTER[board.links[i]!.from]);

function useBox<T extends HTMLElement>(width: number, height: number) {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState({ width, height });
  useBeforePaint(() => {
    const el = ref.current;
    if (!el) return;
    return watchSize(el, () => setSize((s) => (s.width === el.clientWidth && s.height === el.clientHeight ? s : { width: el.clientWidth, height: el.clientHeight })));
  }, []);
  return [ref, size] as const;
}

interface Fit {
  w: number;
  h: number;
  font: number;
  width: number;
  height: number;
}

/** Both pyramids' brick sizes in a box: one above the other, or side by side where it is wider than tall. */
function fitPair(rows: readonly [number, number], big: Side | null, width: number, height: number, gapBetween: number): { fits: [Fit, Fit]; wide: boolean } {
  const wide = width > height * 1.3;
  const scale = ([0, 1] as const).map((side) => (big === null || side === big ? 1 : SMALL)) as [number, number];
  const cols = wide ? rows[0] * scale[0] + rows[1] * scale[1] : Math.max(rows[0] * scale[0], rows[1] * scale[1]);
  const lines = wide ? Math.max(rows[0] * scale[0], rows[1] * scale[1]) : rows[0] * scale[0] + rows[1] * scale[1];
  const gapsX = (wide ? rows[0] + rows[1] - 2 : Math.max(...rows) - 1) * GAP + (wide ? gapBetween : 0);
  const gapsY = (wide ? Math.max(...rows) - 1 : rows[0] + rows[1] - 2) * 3 + (wide ? 0 : gapBetween);
  const w = Math.min(76, (width - gapsX) / cols);
  const h = Math.min(w * 0.95, 60, (height - gapsY) / lines);
  const fits = ([0, 1] as const).map((side) => {
    const cw = Math.floor(w * scale[side]);
    const ch = Math.max(16, Math.floor(h * scale[side]));
    return { w: cw, h: ch, font: Math.round(Math.max(11, Math.min(30, cw * 0.42, ch * 0.6))), width: rows[side] * cw + (rows[side] - 1) * GAP, height: rows[side] * ch + (rows[side] - 1) * 3 };
  }) as [Fit, Fit];
  return { fits, wide };
}

/** A brick's middle in its pyramid's box. */
function middle(fit: Fit, rows: number, cell: number): { x: number; y: number } {
  let r = 0;
  while (npIndex(r + 1, 0) <= cell) r++;
  const c = cell - npIndex(r, 0);
  const left = (fit.width - ((r + 1) * fit.w + r * GAP)) / 2;
  return { x: left + c * (fit.w + GAP) + fit.w / 2, y: r * (fit.h + 3) + fit.h / 2 };
}

/** The linked bricks' rings and marks over one pyramid. */
function LinkMarks({ board, side, fit }: { board: NpPairBoard; side: Side; fit: Fit }) {
  return (
    <>
      {board.links.map((l, i) => {
        const at = middle(fit, board.rows[side], side ? l.b : l.a);
        return (
          <span key={i} data-np-link={i} aria-label={`Linked brick ${i + 1}`} className="pointer-events-none absolute rounded-md" style={{ left: at.x - fit.w / 2 - 1, top: at.y - fit.h / 2 - 1, width: fit.w + 2, height: fit.h + 2, boxShadow: "inset 0 0 0 2px var(--jz-gold)", zIndex: 7 }}>
            <span className="absolute left-0 top-0 rounded px-0.5 font-extrabold leading-none" style={{ fontSize: 10, background: "var(--jz-gold)", color: "var(--jz-ink-gold)" }}>{linkMark(board, i)}</span>
          </span>
        );
      })}
    </>
  );
}

/** The links between the two pyramids, behind their bricks. */
function LinkLines({ board, fits, wide, gap }: { board: NpPairBoard; fits: readonly [Fit, Fit]; wide: boolean; gap: number }) {
  const width = wide ? fits[0].width + gap + fits[1].width : Math.max(fits[0].width, fits[1].width);
  const height = wide ? Math.max(fits[0].height, fits[1].height) : fits[0].height + gap + fits[1].height;
  const origin = (side: Side) => ({ x: wide ? (side ? fits[0].width + gap : 0) : (width - fits[side].width) / 2, y: wide ? (height - fits[side].height) / 2 : side ? fits[0].height + gap : 0 });
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0" width={width} height={height} style={{ transform: "translateX(-50%)", overflow: "visible" }}>
      {board.links.map((l, i) => {
        const [a, b] = ([0, 1] as const).map((side) => {
          const at = middle(fits[side], board.rows[side], side ? l.b : l.a);
          return { x: origin(side).x + at.x, y: origin(side).y + at.y };
        }) as [{ x: number; y: number }, { x: number; y: number }];
        return <line key={i} data-np-link-line={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--jz-gold)" strokeWidth={3} strokeDasharray={i ? "3 5" : undefined} />;
      })}
    </svg>
  );
}

interface Drag {
  stone: number;
  slot: number | null;
  /** The brick the stone is over, where it may stand (depthRev 5 shows it there, in both pyramids when it is linked). */
  over?: number | null;
  x: number;
  y: number;
  startX: number;
  startY: number;
  moved: boolean;
  /** The finger, the stone's own place under it, and whether it has left that place (until then it is a tap). */
  id: number;
  home: DOMRect;
  away: boolean;
}

export function PyramidPairsStage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey = "numpyramid" }: PuzzleStageProps) {
  const data = puzzle as PyramidPairsPuzzle;
  const [log, setLog] = useStageState<string>(stateKey, "pyramidPairsLog", () => "");
  const run = useMemo(() => replayPyramidPairs(data, log), [data, log]);
  /** The signed look (December 2026: pyramidLook.tsx); the intro's saved demo of an older stamp keeps the pyramids it was recorded on. */
  const signed = !inIntroDemo(stateKey) || data.pairs.length === 1;
  const clock = useFinishClock("numpyramid");
  /** The round's answers, once it is over: null in every room and offline (src/lib/roundEnd/moment.ts). */
  const answers = useRoundEndRevealed("numpyramid");
  /** The pyramid enlarged; null for both alike (the signed look's own start). */
  const [big, setBig] = useState<Side | null>(signed ? null : 0);
  const [picked, setPicked] = useState<number | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  /** The pair just passed, held on the screen for a moment. */
  const [held, setHeld] = useState<number | null>(null);
  const [note, setNote] = useState<{ text: string; n: number } | null>(null);
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  const submitted = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTap = useRef<{ stone: number; at: number } | null>(null);
  /** Fingers still down whose tap has already counted. */
  const spent = useRef(new Set<number>());
  const arena = useRef<HTMLDivElement | null>(null);
  // The frame sizes the play area to what is in it, so the room is the whole stage less its line of text and buttons.
  const [root, stage] = useBox<HTMLDivElement>(343, 540);
  const size = { width: stage.width, height: stage.height - FIXED_ROWS };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), NOTE_MS);
    return () => clearTimeout(t);
  }, [note]);
  useEffect(() => {
    onDraftAnswer?.(log);
  }, [log, onDraftAnswer]);

  const total = data.pairs.length;
  /** depthRev 5: one pair, both pyramids always at full size. */
  const single = total === 1;
  const all = run.passed === total;
  const pair = held ?? Math.min(run.passed, total - 1);
  const board = useMemo(() => npPairBoard(data, pair), [data, pair]);
  const stones = run.stones[pair]!;
  const passed = pair < run.passed;
  const failed = run.failed.reduce((a, b) => a + b, 0);
  const busy = locked || submitted.current || held !== null || all || finish !== null;
  const canCheck = !busy && npPairCanCheck(board, stones, run.checked[pair]!);
  const common = board.stones[0]?.side === null;
  const standing = board.empty.filter((s) => stones[s] !== undefined).length;
  useGoalProgress(single ? { done: standing, total: board.empty.length, text: `${standing} of ${board.empty.length} stones` } : { done: run.passed, total, text: `Pair ${pair + 1} of ${total}` });
  useStageGoal("numpyramid", "Each brick sums the two below; a linked brick is one stone");

  useBoardFinish({
    win: ({ reduced }) => {
      setFinish("win");
      if (!signed) requestAnimationFrame(() => gameFx("win", root.current?.querySelector(".np-art") ?? null, { silent: true }));
      return reduced ? 300 : 1200;
    },
    loss: ({ reduced }) => {
      setFinish("loss");
      soundCue("numpyramid.timeUp");
      if (!signed) requestAnimationFrame(() => gameFx("wrong", root.current?.querySelector(".np-art") ?? null, { silent: true }));
      return reduced ? 300 : 1000;
    },
  });

  const say = (text: string) => setNote((n) => ({ text, n: (n?.n ?? 0) + 1 }));
  const send = (event: string) => {
    const next = log ? `${log},${event}` : event;
    setLog(next);
    setPicked(null);
    return { log: next, run: replayPyramidPairs(data, next) };
  };
  const check = () => {
    if (!canCheck) return;
    const after = send("c");
    if (after.run.passed === run.passed) {
      say(`Check failed (-${PYRAMID_PAIR_EACH}). Red sums don't add up`);
      wrongMoveFlash(arena.current);
      return;
    }
    if (after.run.passed === total) {
      submitted.current = true;
      onSubmit(after.log);
      return;
    }
    soundCue("numpyramid.row");
    setHeld(run.passed);
    timer.current = setTimeout(() => {
      timer.current = null;
      setHeld(null);
      setBig(signed ? null : 0);
    }, PASSED_MS);
  };
  const place = (stone: number, slot: number) => {
    if (!npPairFits(board, stone, slot)) {
      const owner = board.owner(slot);
      if (owner !== null) say(`That brick takes a stone from tray ${LETTER[owner]}`);
      return;
    }
    if (stones[slot] === stone) return;
    soundCue(stones[slot] !== undefined && Object.values(stones).includes(stone) ? "numpyramid.swap" : "numpyramid.place");
    send(`${stone}:${slot}`);
  };
  const putBack = (stone: number) => {
    soundCue("numpyramid.unplace");
    send(String(stone));
  };
  const undo = () => {
    if (busy || !run.canUndo) return;
    soundCue("numpyramid.unplace");
    send("u");
  };
  useGameKeys((kind, pressed, event) => {
    if (pressed !== "Enter") return false;
    if (kind === "down" && !event.repeat) check();
    return true;
  });

  /** What is under a point: a brick (its pyramid and slot), the tray, or nothing. */
  const under = (x: number, y: number): { side: Side; slot: number } | "tray" | null => {
    const el = document.elementFromPoint(x, y);
    const cell = el?.closest<HTMLElement>("[data-np-pair-cell]");
    if (cell) {
      const [side, at] = cell.dataset["npPairCell"]!.split(":").map(Number) as [Side, number];
      return { side, slot: board.slot(side, at) };
    }
    return el?.closest("[data-np-tray]") ? "tray" : null;
  };
  /** Two quick thumbs: the first one's tap counts as the second lands. False while a stone is on the move: it keeps the board. */
  const settle = (event: ReactPointerEvent): boolean => {
    spent.current.delete(event.pointerId);
    if (!drag || busy || drag.id === event.pointerId) return true;
    if (drag.away) return false;
    spent.current.add(drag.id);
    setDrag(null);
    tap(drag, under(drag.x, drag.y), event.timeStamp);
    return true;
  };
  // A stone let go outside the stage, or over a button, goes back: the stage itself never hears that lift.
  const finger = drag?.id ?? null;
  useEffect(() => {
    if (finger === null) return;
    const lift = (event: PointerEvent) => {
      if (event.pointerId === finger) window.setTimeout(() => setDrag((d) => (d?.id === finger ? null : d)), 0);
    };
    window.addEventListener("pointerup", lift, true);
    window.addEventListener("pointercancel", lift, true);
    return () => {
      window.removeEventListener("pointerup", lift, true);
      window.removeEventListener("pointercancel", lift, true);
    };
  }, [finger]);
  const start = (event: ReactPointerEvent, stone: number, slot: number | null) => {
    if (busy || !settle(event)) return;
    event.preventDefault();
    event.stopPropagation();
    (event.target as HTMLElement).releasePointerCapture?.(event.pointerId);
    setDrag({ stone, slot, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, moved: false, id: event.pointerId, home: event.currentTarget.getBoundingClientRect(), away: false });
  };
  const move = (event: ReactPointerEvent) => {
    if (!drag || busy || drag.id !== event.pointerId) return;
    const at = single ? under(event.clientX, event.clientY) : null;
    const over = at && at !== "tray" && at.slot !== drag.slot && npPairFits(board, drag.stone, at.slot) ? at.slot : null;
    const moved = drag.moved || Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > TAP_SLIP_PX;
    const { home } = drag;
    const away = drag.away || (moved && (event.clientX < home.left || event.clientX > home.right || event.clientY < home.top || event.clientY > home.bottom));
    setDrag({ ...drag, over, x: event.clientX, y: event.clientY, moved, away });
  };
  const cancel = (event: ReactPointerEvent) => {
    spent.current.delete(event.pointerId);
    if (drag?.id === event.pointerId) setDrag(null);
  };
  const end = (event: ReactPointerEvent) => {
    if (spent.current.delete(event.pointerId) || (drag && drag.id !== event.pointerId)) return;
    if (busy) return setDrag(null);
    const at = under(event.clientX, event.clientY);
    const d = drag;
    setDrag(null);
    if (d?.away) {
      if (at === "tray") {
        if (d.slot !== null) putBack(d.stone);
      } else if (at && board.empty.includes(at.slot)) place(d.stone, at.slot);
      setPicked(null);
      return;
    }
    tap(d, at, event.timeStamp);
  };
  /** A tap on a stone, or (no stone) on whatever is under the finger. */
  const tap = (d: Drag | null, at: ReturnType<typeof under>, when: number) => {
    // On the smaller pyramid it enlarges it (and keeps the stone picked).
    if (at && at !== "tray" && big !== null && at.side !== big) {
      soundCue("numpyramid.pick");
      return setBig(at.side);
    }
    if (d) {
      const before = lastTap.current;
      lastTap.current = { stone: d.stone, at: when };
      if (d.slot !== null && before?.stone === d.stone && when - before.at <= DOUBLE_TAP_MS) {
        lastTap.current = null;
        return putBack(d.stone);
      }
      if (d.slot !== null && picked !== null && picked !== d.stone) return place(picked, d.slot);
      if (picked !== d.stone) soundCue("numpyramid.pick");
      return setPicked(picked === d.stone ? null : d.stone);
    }
    if (picked === null || !at) return;
    if (at === "tray") {
      if (Object.values(stones).includes(picked)) putBack(picked);
    } else if (board.empty.includes(at.slot)) place(picked, at.slot);
  };

  if (signed) {
    const every = board.stones.map((_, i) => i);
    const sides = common ? [{ side: null, stones: every }] : ([0, 1] as const).map((side) => ({ side, stones: every.filter((i) => board.stones[i]!.side === side) })).filter((t) => t.stones.length);
    const scene = pyramidScene(stage.width, stage.height, board.rows, sides, big);
    const golden = held !== null && !clock;
    const hide = drag?.moved ? drag.slot : null;
    const bricks = ([0, 1] as const).map((side) => brickStates(board, stones, side, passed || clock || drag?.moved ? [] : npPairFlags(board, stones, run.checked[pair]!, side), hide)) as [BrickState[], BrickState[]];
    const hover = drag?.moved && drag.over != null ? { slot: drag.over, value: board.stones[drag.stone]!.value } : null;
    const left = board.empty.filter((s) => stones[s] === undefined).length;
    const wanted = answers && clock && clock.outcome.result !== "win" ? wantedStones(answers as PyramidPairsPuzzle, pair, board, stones, bricks) : NONE_WANTED;
    return (
      <div ref={root} data-number-look="" data-pyramid-look="" data-np-pairs="" data-finish={finish ?? undefined} data-play-area data-stage-column="1" className="relative flex min-h-0 w-full flex-1 flex-col" style={NO_TOUCH} onPointerDown={settle} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel}>
        <div ref={arena} data-game-arena="board" style={{ "--arena-max": "none" } as CSSProperties}>
          <NoInstructions />
          <div className="np-room" />
          <SceneUnder board={board} scene={scene} width={stage.width} height={stage.height} clock={clock} gold={golden} />
          {([0, 1] as const).map((side) => (
            <div key={side} role="group" aria-label={`Pyramid ${LETTER[side]}${big === null || side === big ? "" : ", tap to enlarge"}`} data-np-pyramid={side} data-np-big={side === big ? "" : undefined}>
              <Bricks spot={scene.spots[side]} side={side} bricks={bricks[side]} picked={picked === null ? null : board.givens[side].findIndex((g, cell) => g == null && stones[board.slot(side, cell)] === picked)} gold={golden} clock={clock} ghost={hover ? { value: hover.value, cells: board.givens[side].flatMap((g, cell) => (g == null && board.slot(side, cell) === hover.slot ? [cell] : [])) } : null} join={single} />
              {board.givens[side].map((g, cell) => {
                const at = brickAt(scene.spots[side], cell);
                const slot = board.slot(side, cell);
                const stone = g == null ? stones[slot] : undefined;
                return <div key={cell} data-np-pair-cell={`${side}:${cell}`} data-np-picked={stone !== undefined && picked === stone ? "" : undefined} style={{ position: "absolute", zIndex: 5, left: at.x - 1, top: at.y - 1, width: at.w + 2, height: at.h + 2 }} onPointerDown={stone !== undefined ? (e) => start(e, stone, slot) : undefined} />;
              })}
            </div>
          ))}
          <Trays board={board} scene={scene} stones={stones} picked={picked} dragged={drag?.moved ? drag.stone : null} onDown={(e, stone) => start(e, stone, null)} />
          {clock ? <SceneOver board={board} scene={scene} width={stage.width} height={stage.height} clock={clock} bricks={bricks} wanted={wanted} /> : null}
          {single ? null : <button type="button" className="nps-zoom" aria-label={big === null ? "Enlarge the lower pyramid" : "Show both pyramids alike"} style={zoomAt(board, scene, stage.width)} disabled={busy} onPointerUp={(e) => e.stopPropagation()} onClick={() => { soundCue("numpyramid.pick"); setBig(big === null ? 1 : null); }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{big === null ? <path d="M12 2.5H21.5V12M21.5 2.5L2.5 21.5M2.5 12V21.5H12" /> : <path d="M13.5 2.5V10.5H21.5M13.5 10.5L21.5 2.5M2.5 13.5H10.5V21.5M10.5 13.5L2.5 21.5" />}</svg>
          </button>}
          <PlayActions>
            <PlayButton tone="gold" className="nps-check" style={scene.check} disabled={!canCheck} onPointerUp={(e) => { if (!drag?.moved) e.stopPropagation(); }} onClick={check}>Check</PlayButton>
          </PlayActions>
          <p className="sr-only" role="status">{note ? note.text : `${single ? "Two linked pyramids" : `Pair ${pair + 1} of ${total}`}, ${passed ? "built" : left ? `${left} to go` : canCheck ? "ready to check" : "fix the red sums"}${failed ? `, ${failed} failed` : ""}`}</p>
        </div>
        {drag?.moved ? (
          <div className="pointer-events-none" style={{ position: "fixed", zIndex: 50, width: scene.spots[big ?? 0].w, height: scene.spots[big ?? 0].h, fontSize: scene.spots[big ?? 0].font, left: drag.x - scene.spots[big ?? 0].w / 2, top: drag.y - scene.spots[big ?? 0].h - 12 }}>
            <Stone tone={board.stones[drag.stone]!.side === 1 ? "clay" : "teal"}><span>{board.stones[drag.stone]!.value}</span></Stone>
          </div>
        ) : null}
      </div>
    );
  }

  // The trays: A's and B's apart (or the common one), in rows of 44 px stones, their full height kept as stones leave.
  const beside = size.width >= 560 && size.height < 330;
  const trayW = beside ? SIDE_TRAY_W : size.width;
  const perRow = Math.max(1, Math.min(10, Math.floor((trayW - TRAY_EDGE + TRAY_GAP) / (TRAY_W + TRAY_GAP))));
  const ids = board.stones.map((_, i) => i);
  const trays = (common ? [ids] : [ids.filter((i) => board.stones[i]!.side === 0), ids.filter((i) => board.stones[i]!.side === 1)]).filter((t) => t.length);
  const trayRows = trays.reduce((n, t) => n + Math.ceil(t.length / perRow), 0);
  const trayH = finish ? 0 : trayRows * TRAY_W + (trayRows - 1) * 4 + (trays.length - 1) * 4;
  const between = 14;
  const { fits, wide } = fitPair(board.rows, big, size.width - 12 - (beside && !finish ? trayW + 10 : 0), beside ? size.height : Math.max(60, size.height - trayH - 22), between);
  const stoneW = Math.min(60, Math.floor((trayW - TRAY_EDGE - (perRow - 1) * TRAY_GAP) / perRow));
  const placed = new Set(Object.values(stones));
  const toGo = board.empty.filter((s) => stones[s] === undefined).length;
  const pickedValue = drag ? board.stones[drag.stone]!.value : 0;
  const seamsOf = (side: Side): NpSeam[] => {
    if (passed || finish === "win") return npSeams(board.givens[side], npPairValues(board, stones, side), board.rows[side]);
    return npPairFlags(board, stones, run.checked[pair]!, side).map((key) => {
      const [row, col] = key.split(":").map(Number) as [number, number];
      return { row, col, state: "wrong" as const };
    });
  };

  return (
    <div ref={root} data-polish="numpyramid" data-bw-live="" data-redesign="" data-np-redesign="" data-np-pairs="" data-finish={finish ?? undefined} data-play-area data-stage-column="1" className="relative flex min-h-0 w-full flex-1 flex-col items-center gap-1.5 py-0.5 select-none" style={NO_TOUCH} onPointerDown={settle} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel}>
      <div className="nr-counter" data-outcome={finish ?? undefined} role="status">
        {note && !finish ? note.text : <>{finish === "win" ? "Capstone" : finish === "loss" ? "Time ran out" : single ? "Linked pair" : `Pair ${pair + 1}/${total}`}　|　{passed ? "Pair built" : toGo ? `${toGo} to go` : canCheck ? "Ready to check" : "Fix the red sums"}{failed ? `　|　Failed ${failed}` : ""}</>}
      </div>
      <div ref={arena} data-game-arena="board" className={`flex min-h-0 w-full flex-1 items-center justify-center gap-2.5 ${beside ? "flex-row" : "flex-col"}`} style={{ "--arena-max": "none" } as CSSProperties}>
        <div className={`relative flex items-center justify-center ${wide ? "flex-row" : "flex-col"}`} style={{ gap: between, isolation: "isolate" }}>
          <LinkLines board={board} fits={fits} wide={wide} gap={between} />
          {([0, 1] as const).map((side) => {
            const fit = fits[side];
            const values = npPairValues(board, stones, side).map((v, cell) => (drag?.moved && drag.slot !== null && board.givens[side][cell] == null && board.slot(side, cell) === drag.slot ? null : v));
            return (
              <div key={side} role="group" aria-label={`Pyramid ${LETTER[side]}${side === big ? "" : ", tap to enlarge"}`} data-np-pyramid={side} data-np-big={side === big ? "" : undefined} className="relative" style={{ width: fit.width, height: fit.height }}>
                <span className="absolute left-0 top-0 text-sm font-extrabold" style={{ color: "var(--jz-text-2)" }}>{LETTER[side]}</span>
                <Pyramid rows={board.rows[side]} givens={board.givens[side]} values={values} seams={drag?.moved ? undefined : seamsOf(side)} cellW={fit.w} cellH={fit.h} fontSize={fit.font} gap={GAP} rowGap={3} gold={passed || finish === "win"} animate={false} />
                <LinkMarks board={board} side={side} fit={fit} />
                <div className="absolute inset-0 flex flex-col items-center" style={{ gap: 3, zIndex: 8 }}>
                  {Array.from({ length: board.rows[side] }, (_, r) => (
                    <div key={r} className="flex" style={{ gap: GAP }}>
                      {Array.from({ length: r + 1 }, (_, c) => {
                        const cell = npIndex(r, c);
                        const slot = board.slot(side, cell);
                        const stone = board.givens[side][cell] == null ? stones[slot] : undefined;
                        return <div key={c} data-np-pair-cell={`${side}:${cell}`} data-np-picked={stone !== undefined && picked === stone ? "" : undefined} className="rounded-lg" style={{ width: fit.w, height: fit.h, ...(stone !== undefined && picked === stone ? { outline: "3px solid var(--jz-cyan)", outlineOffset: 2 } : {}) }} onPointerDown={stone !== undefined ? (e) => start(e, stone, slot) : undefined} />;
                      })}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div data-np-tray className={`${beside ? "shrink-0" : "np-tray-shelf w-full"} flex flex-col items-center`} style={{ ...NO_TOUCH, gap: 4, width: beside ? trayW : undefined, minHeight: trayH, display: finish ? "none" : undefined }}>
          {trays.map((tray, t) => (
            <div key={t} role="group" aria-label={common ? "Tray for both pyramids" : `Tray ${LETTER[t]}`} className="flex w-full items-center" style={{ paddingTop: t ? 4 : 0 }}>
              <span className="w-3.5 shrink-0 text-center text-sm font-extrabold" style={{ color: "var(--jz-text-2)" }}>{common ? "" : LETTER[t]}</span>
              <div className="flex flex-1 flex-wrap justify-center" style={{ gap: `4px ${TRAY_GAP}px` }}>
                {tray.map((stone) => {
                  const value = board.stones[stone]!.value;
                  return placed.has(stone) ? (
                    <span key={stone} aria-hidden="true" style={{ width: stoneW, height: TRAY_W }} />
                  ) : (
                    <div key={stone} data-np-stone={stone} className={`pyramid-tray-tile np-stone np-loose${picked === stone ? " np-picked" : ""} ${drag?.moved && drag.stone === stone ? "opacity-30" : ""}`} style={{ width: stoneW, height: TRAY_W, fontSize: value >= 100 ? 18 : 22 }} onPointerDown={(e) => start(e, stone, null)}>{value}</div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div data-game-controls="actions" className="flex w-full shrink-0 gap-2 pb-4" style={{ maxWidth: 420 }}>
        <Button type="button" variant="ghost" data-nr-key="" className="np-undo h-12 flex-1" disabled={busy || !run.canUndo} onClick={undo}>Undo</Button>
        <Button type="button" variant="ghost" data-nr-key="" className="np-skip h-12 flex-1" disabled={!canCheck} onClick={check}>Check</Button>
      </div>
      {drag?.moved ? (
        <div className="np-stone np-loose np-ghost pointer-events-none z-50" style={{ position: "fixed", width: fits[big ?? 0].w, height: Math.max(36, fits[big ?? 0].h), fontSize: fits[big ?? 0].font, left: drag.x - fits[big ?? 0].w / 2, top: drag.y - Math.max(36, fits[big ?? 0].h) - 12 }}>{pickedValue}</div>
      ) : null}
    </div>
  );
}

/** A pair's stones as its solution has them, by the values alone. */
function solutionValues(puzzle: PyramidPairsPuzzle, pair: number, side: Side): (number | null)[] | null {
  return puzzle.solutions?.[pair * 2 + side] ?? null;
}

const NONE_WANTED: ReadonlySet<number> = new Set();

/** The tray stones that the loss's light was waiting for: one for each hole in either pyramid's first open course. */
function wantedStones(answers: PyramidPairsPuzzle, pair: number, board: NpPairBoard, stones: NpPairStones, bricks: readonly [readonly BrickState[], readonly BrickState[]]): ReadonlySet<number> {
  const free = new Set(board.stones.map((_, i) => i));
  for (const stone of Object.values(stones)) free.delete(stone);
  const wanted = new Set<number>();
  const slots = new Set<number>();
  for (const side of [0, 1] as const)
    for (const cell of firstHoles(bricks[side], board.rows[side])) {
      const slot = board.slot(side, cell);
      const value = solutionValues(answers, pair, side)?.[cell];
      if (value == null || slots.has(slot)) continue;
      slots.add(slot);
      const link = board.links.find((l) => board.slot(0, l.a) === slot);
      const from = link ? link.from : side;
      const stone = [...free].find((i) => board.stones[i]!.value === value && (board.stones[i]!.side === null || board.stones[i]!.side === from));
      if (stone === undefined) continue;
      free.delete(stone);
      wanted.add(stone);
    }
  return wanted;
}

export function PyramidPairsReveal({ puzzle, myAnswer, myMsRemaining, timeLimitMs }: PuzzleRevealProps) {
  const data = puzzle as PyramidPairsPuzzle;
  const run = useMemo(() => replayPyramidPairs(data, myAnswer ?? ""), [data, myAnswer]);
  const marks: BoardMark[] = data.pairs.map((_, i) => (i < run.passed ? "right" : Object.keys(run.stones[i]!).length ? "wrong" : "open"));
  const [index, setIndex] = useRevealBoard(marks);
  const [side, setSide] = useState<RevealSide>("solution");
  const [host, space] = useBox<HTMLDivElement>(343, 300);
  const board = npPairBoard(data, index);
  const stones: NpPairStones = run.stones[index]!;
  const both = marks[index] !== "right" && !!data.solutions;
  const view: RevealSide = both ? side : "yours";
  const pictures = ([0, 1] as const).map((s) => {
    const mine = brickStates(board, stones, s, [], null);
    const solution = solutionValues(data, index, s);
    return mine.map((b, cell) => {
      if (b.given || !solution) return b;
      const off = b.value !== solution[cell];
      if (view === "solution") return { ...b, value: solution[cell]!, ...(off ? { mark: "fix" as const, attempt: b.value } : {}) };
      return { ...b, mark: b.value === null ? ("missed" as const) : off ? ("wrong" as const) : undefined };
    });
  }) as [BrickState[], BrickState[]];
  const { right, total } = pyramidPairsRight(data, run);
  const failed = run.failed.reduce((a, b) => a + b, 0);
  const used = myMsRemaining === undefined ? null : Math.max(0, (timeLimitMs - myMsRemaining) / 1000);
  return (
    <div className="np-rv flex w-full min-h-0 flex-1 flex-col items-center gap-3" data-np-reveal data-np-pairs="">
      <RevealBoards noun="Pair" marks={marks} index={index} onIndex={(i) => { setIndex(i); setSide("solution"); }}>
        {both ? <RevealView value={view} onChange={setSide} /> : null}
        <div ref={host} aria-label={`Pair ${index + 1}, ${view === "solution" ? "solution" : "yours"}`} data-np-reveal-view={view} className="np-rv-slot">
          <PairPicture board={board} width={space.width} height={Math.max(80, space.height)} bricks={pictures} gold={view === "yours" && marks[index] === "right"} />
        </div>
        <p className="np-rv-note" data-mark={view === "yours" ? marks[index] : "right"} data-np-reveal-note>
          {marks[index] === "right" ? "Built" : view === "solution" ? "Gold outlines show what you missed" : marks[index] === "open" ? "Not reached" : npPairFull(board, stones) ? "Not passed" : "Not finished"}
        </p>
      </RevealBoards>
      <RevealFacts
        facts={[
          data.solutions ? { label: "Stones", value: `${right} of ${total}`, ...(run.passed === data.pairs.length ? { tone: "good" as const } : {}) } : { label: "Pairs", value: `${run.passed} of ${data.pairs.length}` },
          { label: "Failed Checks", value: failed, ...(failed ? { tone: "miss" as const } : {}) },
          used !== null && { label: "Time", value: `${used.toFixed(1)} s` },
        ]}
      />
    </div>
  );
}
