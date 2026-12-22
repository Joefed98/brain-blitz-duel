/**
 * Codebreaker (Logic, Dec 2026, codebreakerRev 1): the stage, the reveal and the intro picture.
 *
 * The player fills the lit row from the glass-peg tray (a tap places a colour in the next hole; a tap on a placed peg
 * lifts it; keys 1–8, Backspace and Enter on a computer) and presses Check. The try is logged on the round clock and the
 * whole log goes to the server's live check (moves.server.ts), which answers only each try's marks: a gold bead a peg in
 * the right place, a gold ring a right colour in the wrong place (codebreaker.ts). The phone never holds the code: it
 * learns it only once cracked (or, in practice, once every row is used). The stage submits the log when the code is
 * cracked or the rows run out; the server grades the same log (standard/codebreaker.server.ts). The phone never sends a
 * score.
 *
 * codebreakerRev 2 (22 Dec 2026, agreed/codebreaker.ts) starts from a free opening row, already marked: it is drawn as
 * row 0 above the player's own, and a row already on the board cannot be checked again (the button says "Tried").
 *
 * Tray notes: a long-press on a colour strikes it out, again ticks it in, again clears it (the player's own notes,
 * display only, never sent).
 *
 * The look is Joe's signed round-3 mockup (PR 752): the brass ledger in its walnut case (codebreakerScene.ts), drawn in
 * 3D on src/lib/three (games/codebreaker3d.ts) where the device allows and in 2D otherwise, the same picture both ways;
 * the row numbers, key words and tap targets are DOM over it. The figure is tries used with par at its right.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { useBoardFinish, useFrameFigure, usePuzzleFrameOn } from "@/components/frame/PuzzleFrame";
import { RevealCaption, RevealNumbers, RevealPanel } from "@/components/puzzles/SpeedRevealKit";
import { useMoveSync } from "@/components/puzzles/useMoveSync";
import { Button } from "@/design/components/Button";
import { canvasRatio } from "@/lib/battery";
import { serverNow } from "@/lib/duel/clock";
import {
  codebreakerDealOf,
  codebreakerPegMarks,
  codebreakerTimeLimitMs,
  decodeCodebreakerLog,
  encodeCodebreakerLog,
  replayCodebreaker,
  type CodebreakerPuzzleData,
  type CodebreakerTry,
} from "@/lib/duel/codebreaker";
import { codebreakerInstructions } from "@/lib/duel/codebreakerText";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useStageState } from "@/lib/duel/stageState";
import type { PuzzleData } from "@/lib/duel/types";
import { count, type Achieved } from "@/lib/finish/achieved";
import { BOARD_TRAY_PAD, FIGURE_GAP, FIGURE_SLOT_H } from "@/lib/frame/puzzleFrame";
import type { SoundId } from "@/lib/fx/manifest";
import { playSound } from "@/lib/sound";
import { loadCodebreakerBoard, codebreakerBoardWanted } from "@/lib/three/codebreakerBoardGate";
import { CB_PEG_ART, type CbBoardSpec, type CodebreakerBoardView } from "@/lib/three/codebreakerBoardTypes";
import { markWebglFailed } from "@/lib/three/gate";
import {
  cbPegX,
  cbRowY,
  codebreakerKeyWords,
  codebreakerLayout,
  codebreakerSpec,
  drawCbPeg,
  drawCodebreakerBoard,
  type CbBoardRow,
  type CbBoardState,
  type CbLayout,
} from "./codebreakerScene";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import "./codebreaker.css";

/** The win and loss on the board (ms), and their calm versions. */
const WIN_MS = 1_500;
const LOSS_MS = 1_100;
const FINISH_REDUCED_MS = 240;
/** A long-press on a tray key (ms) cycles its note. */
const NOTE_PRESS_MS = 450;
/** A mark lands this long after the one before (ms). */
const MARK_STEP_MS = 110;
/** A peg drops into its hole over this long (ms). */
const PEG_DROP_MS = 200;
/** With every row used and no answer from the server, lock in after this long (ms). */
const OUT_WAIT_MS = 2_000;
/** The board's least height (px). */
const MIN_BOARD_H = 260;

type Note = "out" | "in";

function cbSound(cue: SoundId, volume = 0.6): void {
  playSound(cue, volume);
}

/* ================================ The board ================================ */

/** A tray key's glass peg (a small canvas, drawn once per colour and size). */
function PegPicture({ c, size, dim }: { c: number; size: number; dim?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ratio = typeof window === "undefined" ? 1 : canvasRatio();
    const px = Math.round(size * ratio);
    if (el.width !== px) el.width = px;
    if (el.height !== px) el.height = px;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, size, size);
    drawCbPeg(ctx, { x: size / 2, y: size / 2, d: size - 4, c, k: 1, smoky: false });
  }, [c, size]);
  return <canvas ref={ref} className="cb-peg-pic" data-dim={dim ? "" : undefined} style={{ width: size, height: size }} aria-hidden="true" />;
}

/**
 * The board, `X.bw` × `X.bh`: the 3D view when the device allows it (three: true), else the 2D painter; the row numbers,
 * key words, lid marks and the current row's tap targets in DOM over it.
 */
function CodebreakerBoard({
  X,
  st,
  three,
  arena,
  onLift,
  result,
  probe,
}: {
  X: CbLayout;
  st: CbBoardState;
  three: boolean;
  arena?: boolean;
  onLift?: ((slot: number) => void) | undefined;
  /** The finish's result pill over the board (the live round's win or loss), with how far in it is (0 … 1). */
  result?: CbResultPill | null;
  /** The first row is the free opening one: rows are numbered from 0. */
  probe?: boolean;
}) {
  const spec: CbBoardSpec = useMemo(() => codebreakerSpec(X, st), [X, st]);
  const canvas2d = useRef<HTMLCanvasElement>(null);
  const canvas3d = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<CodebreakerBoardView | null>(null);
  const [want3d, setWant3d] = useState(false);
  useEffect(() => {
    if (three) setWant3d(codebreakerBoardWanted());
    else setWant3d(false);
  }, [three]);
  useEffect(() => {
    if (!want3d) return;
    const canvas = canvas3d.current;
    if (!canvas) return;
    let alive = true;
    let made: CodebreakerBoardView | null = null;
    void loadCodebreakerBoard().then((mod) => {
      if (!alive || !mod) {
        if (alive) setWant3d(false);
        return;
      }
      try {
        made = mod.create(canvas, () => {
          markWebglFailed();
          setWant3d(false);
        });
      } catch {
        made = null;
      }
      if (!made) {
        setWant3d(false);
        return;
      }
      setView(made);
    });
    return () => {
      alive = false;
      setView(null);
      try {
        made?.dispose();
      } catch {
        /* display only */
      }
    };
  }, [want3d]);
  const threeOn = want3d && view !== null;
  useLayoutEffect(() => {
    const ratio = typeof window === "undefined" ? 1 : canvasRatio();
    if (threeOn && view) {
      try {
        if (!codebreakerBoardWanted()) {
          setWant3d(false);
          return;
        }
        view.draw(spec, ratio);
        return;
      } catch {
        markWebglFailed();
        setWant3d(false);
      }
    }
    const c = canvas2d.current;
    if (!c) return;
    const dw = Math.max(1, Math.round(spec.w * ratio));
    const dh = Math.max(1, Math.round(spec.h * ratio));
    if (c.width !== dw) c.width = dw;
    if (c.height !== dh) c.height = dh;
    const ctx = c.getContext("2d");
    if (ctx) drawCodebreakerBoard(ctx, spec, ratio);
  });
  const lit = spec.hi ? Math.round((spec.hi.y0 - X.y0 - X.rh) / X.rh) : -1;
  const curRow = st.rows.length;
  const words = codebreakerKeyWords(X);
  const fs = Math.max(11, Math.min(18, Math.round(X.rh * 0.36)));
  return (
    <div
      className="cb-board"
      data-game-arena={arena ? "codebreaker" : undefined}
      data-cb-board=""
      data-cb-3d={threeOn ? "" : undefined}
      data-cb-light={spec.light}
      data-cb-edge={result ? result.kind : undefined}
      style={{ width: X.bw, height: X.bh, ["--cb-fs" as string]: `${fs}px` }}
    >
      <canvas ref={canvas3d} className="cb-canvas" data-cb-layer="3d" hidden={!want3d} style={{ width: X.bw, height: X.bh }} aria-hidden="true" />
      <canvas ref={canvas2d} className="cb-canvas" data-cb-layer="2d" hidden={threeOn} style={{ width: X.bw, height: X.bh }} aria-hidden="true" />
      {Array.from({ length: st.tries }, (_, t) => (
        <span key={t} className="cb-rownum" data-cb-row={t + 1} data-lit={t === lit ? spec.hi?.kind : undefined} style={{ left: X.padX, width: X.idxW, top: cbRowY(X, t) }} aria-hidden="true">
          {probe ? t : t + 1}
        </span>
      ))}
      {spec.lid.open < 0.5
        ? Array.from({ length: st.pegs }, (_, i) => (
            <span key={i} className="cb-lidmark" style={{ left: cbPegX(X, i), top: cbRowY(X, -1) }} aria-hidden="true">
              ?
            </span>
          ))
        : null}
      {spec.lid.open > 0.5 ? (
        <span className="cb-codeword" data-tone={st.finish === "loss" ? "warn" : undefined} style={{ right: X.padX + 2, top: cbRowY(X, -1) }} aria-hidden="true">
          CODE
        </span>
      ) : null}
      {words.map((w) => (
        <span key={w.text} className="cb-keyword" style={{ left: w.x, top: w.y }} aria-hidden="true">
          {w.text}
        </span>
      ))}
      {onLift && curRow < st.tries
        ? st.cur.map((c, i) =>
            c === null ? null : (
              <button
                key={i}
                type="button"
                className="cb-lift"
                data-cb-slot={i}
                aria-label={`Lift peg ${i + 1}`}
                style={{ left: cbPegX(X, i) - X.d / 2, top: cbRowY(X, curRow) - X.rh / 2, width: X.d, height: X.rh }}
                onClick={() => onLift(i)}
              />
            ),
          )
        : null}
      {result ? <ResultPill pill={result} X={X} /> : null}
    </div>
  );
}

/** The finish's words on the board (Joe's mockup): "Cracked on try 5 / level with par +196", "Out of tries / the code was under the lid +38". */
export interface CbResultPill {
  kind: "win" | "loss";
  title: string;
  sub: string;
  /** The server's stored score from the verdict; absent at the buzzer (no verdict yet), when no figure is shown. */
  score?: number;
  /** 0 … 1: the pill's fade and rise in. */
  k: number;
}

/** The win's line under "Cracked on try n": the tries used against par. */
export function cbParWords(used: number, par: number): string {
  const d = used - par;
  return d === 0 ? "level with par" : d < 0 ? `${-d} under par` : `${d} over par`;
}

function ResultPill({ pill, X }: { pill: CbResultPill; X: CbLayout }) {
  const top = Math.round(X.bh * (pill.kind === "win" ? 0.78 : 0.62));
  return (
    <div className="cb-result" data-cb-result={pill.kind} style={{ top, opacity: pill.k, transform: `translate(-50%, calc(-50% + ${Math.round((1 - pill.k) * 10)}px))` }}>
      <span className="cb-result-badge" aria-hidden="true">
        <svg viewBox="0 0 24 24">{pill.kind === "win" ? <path d="M6.5 12.4 10.2 16 17.5 8.4" /> : <path d="M8 8l8 8M16 8l-8 8" />}</svg>
      </span>
      <span className="cb-result-words">
        <b>{pill.title}</b>
        <small>{pill.sub}</small>
      </span>
      {pill.score !== undefined ? <span className="cb-result-score">+{pill.score}</span> : null}
    </div>
  );
}

/** A board's size that fits `w` × `h` (the layout's own width cap and row height). */
function boardLayout(pegs: number, tries: number, w: number, h: number): CbLayout {
  return codebreakerLayout(pegs, tries, w, h);
}

/* ================================ The tray ================================ */

function TrayKey({ c, notes, onPlace, onNote, disabled }: { c: number; notes: Partial<Record<number, Note>>; onPlace: (c: number) => void; onNote: (c: number) => void; disabled: boolean }) {
  const timer = useRef<number | null>(null);
  const noted = useRef(false);
  const note = notes[c];
  const art = CB_PEG_ART[c]!;
  const down = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (disabled || e.button > 0) return;
    noted.current = false;
    timer.current = window.setTimeout(() => {
      noted.current = true;
      onNote(c);
    }, NOTE_PRESS_MS);
  };
  const cancel = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  };
  return (
    <button
      type="button"
      className="cb-key"
      data-cb-key={c}
      data-note={note}
      disabled={disabled}
      aria-label={`${art.name} ${art.glyph}${note === "out" ? ", struck out" : note === "in" ? ", ticked in" : ""}`}
      onPointerDown={down}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        if (noted.current) {
          noted.current = false;
          return;
        }
        onPlace(c);
      }}
    >
      <PegPicture c={c} size={40} dim={note === "out"} />
      {note === "out" ? (
        <svg className="cb-note-out" viewBox="0 0 44 44" aria-hidden="true">
          <path d="M9 35 35 9" />
        </svg>
      ) : null}
      {note === "in" ? (
        <svg className="cb-note-in" viewBox="0 0 18 18" aria-hidden="true">
          <circle cx="9" cy="9" r="8" />
          <path d="M5 9.2 7.8 12 13 6.4" />
        </svg>
      ) : null}
    </button>
  );
}

/* ================================ The stage ================================ */

type Finish = { kind: "win" | "loss"; at: number; reduced: boolean; score?: number };

interface CbResult {
  marks: [number, number][];
  cracked: boolean;
  out: boolean;
  code: number[] | null;
}

function CodebreakerStage({ puzzle, phaseStartedAt, locked, onSubmit, onDraftAnswer, checkMoves, stateKey }: PuzzleStageProps) {
  const deal = codebreakerDealOf(puzzle);
  const key = stateKey ?? `codebreaker:${phaseStartedAt}`;
  const pegs = deal?.pegs ?? 4;
  const [tries, setTries] = useStageState<CodebreakerTry[]>(key, "cbTries", () => []);
  const [result, setResult] = useStageState<CbResult>(key, "cbResult", () => ({ marks: [], cracked: false, out: false, code: null }));
  const [cur, setCur] = useStageState<(number | null)[]>(key, "cbCur", () => new Array<number | null>(pegs).fill(null));
  const [notes, setNotes] = useStageState<Partial<Record<number, Note>>>(key, "cbNotes", () => ({}));
  const [finish, setFinish] = useState<Finish | null>(null);
  const [, setTick] = useState(0);
  const submitted = useRef(false);
  const framed = usePuzzleFrameOn();
  /** When each placed draft peg and each row's marks arrived (performance.now ms), for the drop-in and the landing. */
  const placedAt = useRef<number[]>([]);
  const markedAt = useRef<number[]>([]);
  const lastMotion = useRef(0);

  const encoded = encodeCodebreakerLog(tries);
  useEffect(() => {
    if (deal) onDraftAnswer?.(encoded);
  }, [encoded]); // eslint-disable-line react-hooks/exhaustive-deps

  const latestTries = useRef(tries);
  latestTries.current = tries;
  const sync = useMoveSync(checkMoves, "codebreaker", (view, sent) => {
    if (sent !== encodeCodebreakerLog(latestTries.current)) return;
    setResult((prev) => {
      const now = performance.now();
      for (let t = prev.marks.length; t < view.marks.length; t++) markedAt.current[t] = now + (t - prev.marks.length) * 200;
      if (view.marks.length > prev.marks.length) {
        lastMotion.current = now + MARK_STEP_MS * pegs + 400;
        cbSound("codebreaker.mark", 0.5);
      }
      return { marks: view.marks, cracked: view.cracked, out: view.out, code: view.code ?? prev.code };
    });
  });

  // After a remount with tries still unanswered, ask again.
  useEffect(() => {
    if (deal && tries.length > result.marks.length) sync(encodeCodebreakerLog(tries));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const waiting = tries.length > result.marks.length;
  const over = result.cracked || result.out;
  const rowsLeft = deal ? deal.tries - tries.length : 0;

  // Cracked or out of rows: send the log once (with every row used and no answer, after a short wait).
  useEffect(() => {
    if (!deal || submitted.current || locked) return;
    if (over) {
      submitted.current = true;
      onSubmit(encoded);
      return;
    }
    if (rowsLeft <= 0) {
      const timer = window.setTimeout(() => {
        if (submitted.current) return;
        submitted.current = true;
        onSubmit(encodeCodebreakerLog(latestTries.current));
      }, OUT_WAIT_MS);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [over, rowsLeft, locked]); // eslint-disable-line react-hooks/exhaustive-deps

  const playing = !!deal && !locked && !over && !finish && rowsLeft > 0;

  /** The filled row is already on the board (codebreakerRev 2 refuses it). */
  const tried = !!deal?.probe && [deal.probe, ...tries].some((x) => x.pegs.join("") === cur.join(""));

  const place = (c: number) => {
    if (!playing || !deal || c >= deal.colours) return;
    const i = cur.indexOf(null);
    if (i < 0) return;
    if (!deal.repeats && cur.includes(c)) return;
    const next = cur.slice();
    next[i] = c;
    placedAt.current[i] = performance.now();
    lastMotion.current = performance.now() + PEG_DROP_MS + 50;
    setCur(next);
    cbSound("codebreaker.place", 0.45);
  };
  const lift = (i: number) => {
    if (!playing || cur[i] === null) return;
    const next = cur.slice();
    next[i] = null;
    setCur(next);
    cbSound("codebreaker.lift", 0.4);
  };
  const liftLast = () => {
    for (let i = cur.length - 1; i >= 0; i--) if (cur[i] !== null) return lift(i);
  };
  const clear = () => {
    if (!playing) return;
    setCur(new Array<number | null>(pegs).fill(null));
  };
  const check = () => {
    if (!playing || waiting || cur.some((c) => c === null) || tried) return;
    const at = Math.max(Math.round(serverNow() - phaseStartedAt), tries[tries.length - 1]?.t ?? 0);
    const next = [...tries, { pegs: cur.map((c) => c!), t: at }];
    setTries(next);
    setCur(new Array<number | null>(pegs).fill(null));
    cbSound("codebreaker.check", 0.55);
    sync(encodeCodebreakerLog(next));
  };
  const note = (c: number) => {
    setNotes((prev) => {
      const now = prev[c];
      const nx: Note | undefined = now === undefined ? "out" : now === "out" ? "in" : undefined;
      const out = { ...prev };
      if (nx) out[c] = nx;
      else delete out[c];
      return out;
    });
    cbSound("codebreaker.note", 0.35);
  };

  useEffect(() => {
    if (!deal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[1-8]$/.test(e.key)) {
        e.preventDefault();
        place(Number(e.key) - 1);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        liftLast();
      } else if (e.key === "Enter") {
        e.preventDefault();
        check();
      } else if (e.key === "Escape") {
        clear();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  // A frame clock only while something moves (a peg dropping, marks landing, the finish).
  const finishLive = !!finish && performance.now() - finish.at < (finish.kind === "win" ? WIN_MS : LOSS_MS) + 200;
  const moving = performance.now() < lastMotion.current || finishLive;
  useEffect(() => {
    if (!moving) return;
    let raf = 0;
    const frame = () => {
      setTick((v) => v + 1);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  });

  // The board's size: the play space less the tray and, in the frame, the figure's slot above.
  const space = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = space.current;
    if (!el) return;
    const region = el.closest<HTMLElement>("[data-game-stage]") ?? el;
    const controls = region.querySelector<HTMLElement>("[data-cb-tray]");
    const read = () => {
      const w = Math.floor(el.clientWidth) || 360;
      const slot = framed ? FIGURE_SLOT_H + 2 * FIGURE_GAP + 2 * BOARD_TRAY_PAD : 0;
      const h = Math.floor(Math.max(MIN_BOARD_H, region.clientHeight - (controls?.offsetHeight ?? 120) - 8 - slot));
      setBox((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(region);
    ro.observe(el);
    if (controls) ro.observe(controls);
    return () => ro.disconnect();
  }, [framed]);

  useBoardFinish({
    win: (fin) => {
      setFinish({ kind: "win", at: performance.now(), reduced: fin.reduced, ...(fin.score !== undefined ? { score: fin.score } : {}) });
      cbSound("codebreaker.unlock", 0.7);
      return fin.reduced ? FINISH_REDUCED_MS : WIN_MS;
    },
    loss: (fin) => {
      setFinish({ kind: "loss", at: performance.now(), reduced: fin.reduced, ...(fin.score !== undefined ? { score: fin.score } : {}) });
      cbSound("codebreaker.locked", 0.6);
      return fin.reduced ? FINISH_REDUCED_MS : LOSS_MS;
    },
    // Out of tries ends the round before the clock: the loss plays as that wrong verdict lands.
    lossOnVerdict: true,
  });

  const used = result.marks.length;
  const lost = finish?.kind === "loss" || (result.out && !result.cracked);
  useFrameFigure(
    deal
      ? {
          value: used,
          unit: used === 1 ? "try" : "tries",
          layout: "row",
          side: [{ kind: "big", label: "par", value: deal.par }],
          ...(finish?.kind === "win" || result.cracked ? { tone: "gold" as const } : lost ? { tone: "warn" as const } : rowsLeft === 1 && !waiting ? { tone: "caution" as const } : {}),
        }
      : null,
  );

  const probe = deal?.probe;
  const boardRows = (deal?.tries ?? 0) + (probe ? 1 : 0);
  const X = useMemo(() => (box && deal ? boardLayout(deal.pegs, boardRows, box.w, box.h) : null), [box, deal?.pegs, boardRows]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!deal) return null;

  const nowMs = performance.now();
  const rows: CbBoardRow[] = tries.map((x, t) => {
    const m = result.marks[t] ?? null;
    const since = m ? nowMs - (markedAt.current[t] ?? 0) : 0;
    return { pegs: x.pegs, marks: m, shown: m ? Math.max(0, since / MARK_STEP_MS) : 0 };
  });
  if (probe) rows.unshift({ pegs: probe.pegs, marks: [probe.beads, probe.rings] });
  // Until a try's marks are back it shows as checked with empty pits; the draft row waits below it.
  const won = result.cracked;
  const lidK = finish ? (finish.reduced ? 1 : Math.min(1, Math.max(0, (nowMs - finish.at - 250) / 600))) : 0;
  const st: CbBoardState = {
    pegs: deal.pegs,
    tries: boardRows,
    code: result.code,
    rows,
    cur: rows.length < boardRows && !won ? cur : new Array<number | null>(deal.pegs).fill(null),
    curK: cur.map((_, i) => Math.min(1, (nowMs - (placedAt.current[i] ?? 0)) / PEG_DROP_MS)),
    finish: finish?.kind ?? (won ? "win" : null),
    reveal: false,
    lid: (finish?.kind === "win" || won) && finish ? lidK : finish?.kind === "loss" && result.code ? lidK : 0,
  };
  const full = !cur.some((c) => c === null);
  // The finish's pill: in after the lid has begun to move (at once under reduced motion).
  const pillK = finish ? (finish.reduced ? 1 : Math.min(1, Math.max(0, (nowMs - finish.at - 450) / 300))) : 0;
  const outOfTries = result.out || tries.length >= deal.tries;
  const resultPill: CbResultPill | null = finish
    ? {
        kind: finish.kind,
        title: finish.kind === "win" ? `Cracked on try ${Math.max(1, used)}` : outOfTries ? "Out of tries" : "Out of time",
        sub: finish.kind === "win" ? cbParWords(used, deal.par) : result.code ? "the code was under the lid" : "the code stays locked",
        ...(finish.score !== undefined ? { score: finish.score } : {}),
        k: pillK,
      }
    : null;
  const perRow = deal.colours > 7 ? 4 : deal.colours;
  const keyRows: number[][] = [];
  for (let r0 = 0; r0 < deal.colours; r0 += perRow) keyRows.push(Array.from({ length: Math.min(perRow, deal.colours - r0) }, (_, i) => r0 + i));
  const twoRows = keyRows.length > 1;
  const clearBtn = (
    <Button variant="secondary" size={50} className="cb-clear" data-cb-clear="" disabled={!playing || cur.every((c) => c === null)} onClick={clear}>
      Clear
    </Button>
  );
  const checkBtn = (
    <Button variant="gold" size={50} className="cb-check" data-cb-check="" disabled={!playing || !full || waiting || tried} onClick={check}>
      {tried ? "Tried" : "Check"}
    </Button>
  );
  const status = tried ? "You have already tried this row" : won ? "Cracked" : lost ? "Out of tries" : waiting ? "Checking" : `Try ${Math.min(tries.length + 1, deal.tries)} of ${deal.tries}`;
  return (
    <div className="cb-stage" data-stage-column="2" data-cb-stage="" data-level={deal.level ?? "normal"} data-cb-finish={finish?.kind} data-cb-tries={tries.length} data-cb-marks={used}>
      <div ref={space} className="cb-space">
        {X ? <CodebreakerBoard X={X} st={st} three arena onLift={playing ? lift : undefined} result={resultPill} probe={!!probe} /> : null}
      </div>
      <div className="cb-tray" data-cb-tray="" data-game-controls="buttons" data-two-rows={twoRows ? "" : undefined}>
        <span className="sr-only" role="status">
          {status}
        </span>
        {keyRows.map((row, ri) => (
          <div key={ri} className="cb-tray-row">
            {row.map((c) => (
              <TrayKey key={c} c={c} notes={notes} onPlace={place} onNote={note} disabled={!playing || (!deal.repeats && cur.includes(c))} />
            ))}
            {twoRows ? (ri === 0 ? clearBtn : checkBtn) : null}
          </div>
        ))}
        {!twoRows ? (
          <div className="cb-tray-actions">
            {clearBtn}
            {checkBtn}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ================================ The intro picture ================================ */

/** A fixed picture for the round intro: Normal's board two tries in (the mockup's Play 1). */
function CodebreakerIntroExample() {
  const el = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const d = el.current;
    if (!d) return;
    const read = () => setW(Math.floor(d.clientWidth) || 320);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(d);
    return () => ro.disconnect();
  }, []);
  const X = useMemo(() => (w > 0 ? codebreakerLayout(4, 4, w, Math.round(Math.min(300, Math.max(220, w * 0.7)))) : null), [w]);
  const st = useMemo<CbBoardState>(
    () => ({
      pegs: 4,
      tries: 4,
      code: null,
      rows: [
        { pegs: [1, 1, 3, 5], marks: [1, 1] },
        { pegs: [5, 5, 3, 4], marks: [1, 0] },
      ],
      cur: [5, 1, null, null],
      finish: null,
      reveal: false,
      lid: 0,
    }),
    [],
  );
  return (
    <div ref={el} className="cb-example" data-cb-example="">
      {X ? <CodebreakerBoard X={X} st={st} three={false} /> : null}
    </div>
  );
}

/* ================================ The reveal ================================ */

function CodebreakerReveal({ puzzle: stored, myAnswer }: PuzzleRevealProps) {
  const deal = codebreakerDealOf(stored);
  const el = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const d = el.current;
    if (!d) return;
    const read = () => setW(Math.floor(d.clientWidth) || 340);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(d);
    return () => ro.disconnect();
  }, []);
  const replay = useMemo(() => {
    if (!deal || !deal.code) return null;
    const limit = codebreakerTimeLimitMs(deal);
    return replayCodebreaker(deal.code, decodeCodebreakerLog(myAnswer ?? "", deal, limit).tries, deal.tries);
  }, [deal, myAnswer]);
  const X = useMemo(() => {
    if (!deal || w <= 0) return null;
    const rh = 44;
    const h = Math.round((deal.tries + 1.3) * rh + 14 + 26 + 6);
    const alone = codebreakerLayout(deal.pegs, deal.tries, w, h);
    if (!deal.probe) return alone;
    // The opening row fits in the size the tries alone had, its height shared out evenly, so the board is no smaller.
    const L = codebreakerLayout(deal.pegs, deal.tries + 1, w, h);
    return { ...L, rh: L.rh + (alone.bh - L.bh) / L.R, bh: alone.bh };
  }, [deal, w]);
  if (!deal) return null;
  const code = deal.code ?? null;
  const st: CbBoardState = {
    pegs: deal.pegs,
    tries: deal.tries + (deal.probe ? 1 : 0),
    code,
    rows: [...(deal.probe ? [deal.probe] : []), ...(replay?.rows ?? [])].map((r) => ({ pegs: r.pegs, marks: [r.beads, r.rings], ...(code ? { truth: codebreakerPegMarks(code, r.pegs) } : {}) })),
    cur: new Array<number | null>(deal.pegs).fill(null),
    finish: replay?.cracked ? "win" : null,
    reveal: true,
    lid: code ? 1 : 0,
  };
  const used = replay?.rows.length ?? 0;
  const secs = replay?.crackMs != null ? Math.round(replay.crackMs / 1000) : null;
  return (
    <>
      <RevealNumbers
        testId="codebreaker"
        items={[
          { id: "tries", label: replay?.cracked ? "Cracked in" : "Tries", value: `${used} of ${deal.tries}`, tone: replay?.cracked ? "gold" : "warn" },
          { id: "par", label: "Par", value: deal.par, ...(replay?.cracked && used <= deal.par ? { tone: "good" as const } : {}) },
          secs !== null ? { id: "time", label: "Time", value: `${secs} s` } : null,
        ]}
      />
      <RevealPanel title="The code" testId="codebreaker">
        <div ref={el} className="cb-reveal-board" data-cb-reveal="">
          {X ? <CodebreakerBoard X={X} st={st} three={false} probe={!!deal.probe} /> : null}
        </div>
        <RevealCaption>{`${deal.pegs} pegs · ${deal.colours} colours${deal.repeats ? "" : " · no repeats"} · same code for everyone`}</RevealCaption>
      </RevealPanel>
    </>
  );
}

/** Stage 12's shared finish: the try that cracked it, or the tries used, from the same replay the server grades with. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  const deal = codebreakerDealOf(puzzle);
  if (!deal) return null;
  const limit = codebreakerTimeLimitMs(deal);
  const tries = decodeCodebreakerLog(answer ?? "", deal, limit).tries;
  if (!deal.code) return count(Math.min(tries.length, deal.tries), deal.tries, "tries", { one: "try" });
  const r = replayCodebreaker(deal.code, tries, deal.tries);
  // A crack reads as the mockup's toast ("Cracked on try 5"): a count of the tries would read short of its total on a
  // correct finish (puzzle-finish-check).
  if (r.cracked) return { text: `Cracked on try ${r.crackedOn ?? r.rows.length}` };
  return count(r.rows.length, deal.tries, "tries", { one: "try" });
}

export const codebreakerPuzzle: PuzzleDefinition = {
  key: "codebreaker",
  name: gameDisplayName("codebreaker"),
  category: "logic",
  // Normal's clock; each stored deal carries its level's (`timeLimitMs`, codebreakerLevels.ts).
  timeLimitMs: 120_000,
  revealMs: 6_000,
  generate: () => ({ type: "codebreaker", codebreakerRev: 1, pegs: 4, colours: 6, repeats: true, tries: 8, par: 5, timeLimitMs: 120_000, fullByMs: 40_000 }) satisfies CodebreakerPuzzleData,
  /** Graded from the try log on the server; the score is the server's. */
  check: () => false,
  revealHeading: "The code",
  IntroExample: CodebreakerIntroExample,
  Stage: CodebreakerStage,
  Reveal: CodebreakerReveal,
  achieved,
};

/** The definition's parts with its help words (codebreakerText.ts), as the first half's checks read them. */
export const codebreakerPuzzleParts = { ...codebreakerPuzzle, instructions: codebreakerInstructions() };

export { CodebreakerStage, CodebreakerReveal, CodebreakerIntroExample };
